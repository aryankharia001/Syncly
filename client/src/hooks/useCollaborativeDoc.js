import { useEffect, useRef, useState } from "react";
import { socket } from "../services/socket.js";
import { applyOperation } from "../../../shared/crdt.js";

export function useCollaborativeDoc(documentId) {
  const [document, setDocument] = useState([]);
  const actorId = useRef(crypto.randomUUID());
  const sequence = useRef(0);
  const cursorPosRef = useRef(0);
  const pendingOperationsRef = useRef(new Map());
  const lastServerSeqRef = useRef(0);
  const textRef = useRef(null);

  const [isConnected, setIsConnected] = useState(socket.connected);
  const isConnectedRef = useRef(socket.connected);

  function flushPendingOperations() {
    for (const operation of pendingOperationsRef.current.values()) {
      socket.emit("doc-op", {
        documentId,
        operation
      });
    }
  }

  // join this document on mount, leave it on unmount
  useEffect(() => {
    if (!documentId) return;

    pendingOperationsRef.current.clear();
    lastServerSeqRef.current = 0;
    setDocument([]);

    socket.emit("join-doc", {
      docId: documentId,
      lastServerSeq: lastServerSeqRef.current,
      isReconnect: false
    });

    return () => {
      socket.emit("leave-doc", documentId);
    };
  }, [documentId]);

  // flush ops queue only after receiving the server ops
  useEffect(() => {
    const handler = () => {
      flushPendingOperations();
    };
    socket.on("sync-complete", handler);

    return () => {
      socket.off("sync-complete", handler);
    };
  }, [documentId]);

  // stop sending op to server while disconnect
  // start sending op from pending operations on connect
  useEffect(() => {
    const connectHandler = () => {
      setIsConnected(true);
      isConnectedRef.current = true;

      if (documentId) {
        socket.emit("join-doc", {
          docId: documentId,
          lastServerSeq: lastServerSeqRef.current,
          isReconnect: true
        });
      }
    };

    const disconnectHandler = () => {
      setIsConnected(false);
      isConnectedRef.current = false;
    };

    socket.on("connect", connectHandler);
    socket.on("disconnect", disconnectHandler);

    return () => {
      socket.off("connect", connectHandler);
      socket.off("disconnect", disconnectHandler);
    };
  }, [documentId]);

  // apply all the missed ops after reconnecting
  useEffect(() => {
    const handler = (operations) => {
      setDocument((currentDoc) => {
        let updatedDoc = currentDoc;

        for (const operation of operations) {
          updatedDoc = applyOperation(updatedDoc, operation);
        }

        return updatedDoc;
      });

      if (operations.length > 0) {
        lastServerSeqRef.current = operations[operations.length - 1].serverSeq;
      }
    };

    socket.on("missed-ops", handler);

    return () => {
      socket.off("missed-ops", handler);
    };
  }, [documentId]);

  // retries logic for operations that don't receive an ack
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isConnectedRef.current) return;
      flushPendingOperations();
    }, 3000);

    return () => clearInterval(interval);
  }, [documentId]);

  // used to delete from the pending operation queue
  useEffect(() => {
    const handler = (data) => {
      pendingOperationsRef.current.delete(data.operationId);
      lastServerSeqRef.current = Math.max(lastServerSeqRef.current, data.serverSeq);
    };
    socket.on("operation-ack", handler);
    return () => {
      socket.off("operation-ack", handler);
    };
  }, [documentId]);

  // loading already typed doc to new joiners
  useEffect(() => {
    const handler = (data) => {
      setDocument(data.state);
      lastServerSeqRef.current = data.latestServerSeq;
    };

    socket.on("document-state", handler);

    return () => {
      socket.off("document-state", handler);
    };
  }, [documentId]);

  // text cursor position using cursor ref
  useEffect(() => {
    if (!textRef.current) return;

    textRef.current.selectionStart = cursorPosRef.current;
    textRef.current.selectionEnd = cursorPosRef.current;
  }, [document]);

  // typing operations from server to client
  useEffect(() => {
    const handler = (data) => {
      lastServerSeqRef.current = Math.max(lastServerSeqRef.current, data.serverSeq);
      setDocument((currentDoc) => applyOperation(currentDoc, data));
    };

    socket.on("doc-op", handler);

    return () => {
      socket.off("doc-op", handler);
    };
  }, [documentId]);

  // showing document text that is not deleted
  const getDocumentText = () => {
    return document
      .filter((item) => !item.deleted)
      .map((item) => item.char)
      .join("");
  };

  // getting only visible or non deleted characters in doc
  const getCharacterBeforeFunction = (visibleCursorPos) => {
    let visibleCount = 0;
    for (const character of document) {
      if (character.deleted) continue;
      visibleCount++;
      if (visibleCount === visibleCursorPos) return character;
    }
    return null;
  };

  // typing in the editor
  const handleKeyDown = (e) => {
    e.preventDefault(); // disabling default features of the browser editor

    if (e.key.length !== 1 && e.key !== "Backspace") {
      return;
    }

    // if key is any letter
    if (e.key.length === 1) {
      const cursorPos = textRef.current.selectionStart;
      const previousCharacter = getCharacterBeforeFunction(cursorPos);
      sequence.current++;
      const operationalId = `${actorId.current}:${sequence.current}`;

      const op = {
        type: "insert",
        actorId: actorId.current,
        id: operationalId,
        afterId: previousCharacter?.id ?? null,
        character: e.key
      };

      cursorPosRef.current = cursorPos + 1;
      setDocument((currentDoc) => applyOperation(currentDoc, op));

      // storing op in pending queue and waiting for their ack
      pendingOperationsRef.current.set(op.id, op);

      socket.emit("doc-op", {
        documentId,
        operation: op
      });
      return;
    }

    if (e.key === "Backspace") {
      sequence.current++;
      const operationalId = `${actorId.current}:${sequence.current}`;
      const cursorPos = textRef.current.selectionStart;
      const targetToDelete = getCharacterBeforeFunction(cursorPos);
      if (!targetToDelete) return;
      const op = {
        id: operationalId,
        actorId: actorId.current,
        type: "delete",
        targetId: targetToDelete.id
      };
      cursorPosRef.current = cursorPos - 1;
      setDocument((currentDoc) => applyOperation(currentDoc, op));

      // storing op in pending queue and waiting for their ack
      pendingOperationsRef.current.set(op.id, op);

      socket.emit("doc-op", {
        documentId,
        operation: op
      });
    }
  };

  return {
    text: getDocumentText(),
    isConnected,
    textRef,
    handleKeyDown
  };
}