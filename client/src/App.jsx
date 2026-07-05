  import { useRef } from "react";
import { useEffect, useState } from "react";
  import { io } from "socket.io-client";
import { applyOperation } from "../../shared/crdt.js";

  const socket = io("http://localhost:3000");

  function App() {
    const [document, setDocument] = useState([]);
    const [openTextArea, setOpenTextArea] = useState(false);
    const docId = useRef("");
    const docs = ["123","124","125"];
    const actorId = useRef(crypto.randomUUID());
    const sequence = useRef(0);
    const cursorPosRef = useRef(0);
    const pendingOperationsRef = useRef(new Map());

    const getDocumentText = () => {
      return document
        .filter(item => !item.deleted)
        .map((item) => item.char)
        .join("");
    }

    const getCharacterBeforeFunction = (visibleCursorPos) => {
      let visibleCount = 0;
      for (const character of document) {
        if (character.deleted) continue;
        visibleCount++;
        if (visibleCount === visibleCursorPos) return character;
      }
      return null;
    }

    // retries logic for operations that doesnt receives an ack
    useEffect(() => {
        const interval = setInterval(() => {
          for (const operation of pendingOperationsRef.current.values()) {
              socket.emit("doc-op", {
                documentId: docId.current,
                operation
              })
          }
        }, 3000)

        return () => clearInterval(interval);
    }, [])

    // used to delete from the pending operation queue
    useEffect(() => {
        const handler = (data) => {
            pendingOperationsRef.current.delete(data.operationId);
        };
        socket.on("operation-ack", handler);
        return () => {
            socket.off("operation-ack", handler);
        };
    }, []);

    useEffect(() => {
      const handler = (serverDoc) => {
        setDocument(serverDoc);
      }

      socket.on("document-state", handler);

      return () => {
        socket.off("document-state", handler);
      }
    }, []);

    const textRef = useRef(null);

    const joinDocButton = (newDocId) => {

      pendingOperationsRef.current.clear(); // clearing queue so that op from one room dont apply to another room

      if (docId.current) {
        socket.emit("leave-doc", docId.current);
      }
      setDocument([]);
      
      docId.current = newDocId;
      socket.emit("join-doc", newDocId);
      setOpenTextArea(true);
    }

    useEffect(() => {
      if (!textRef.current) return;

      textRef.current.selectionStart = cursorPosRef.current;
      textRef.current.selectionEnd = cursorPosRef.current;
    }, [document])

    useEffect(() => {
      const handler = (data) => {
        setDocument(currentDoc => applyOperation(currentDoc, data))
      }
      socket.on("doc-op", handler)

      return () => {
        socket.off("doc-op", handler)
      }
    }, [])


    const handleKeyDown = (e) => {
      e.preventDefault();
      if (e.key.length != 1 && e.key != "Backspace") {
        return;
      }
      
      if (e.key.length == 1) {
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
        }
        
        
        cursorPosRef.current = cursorPos+1;
        setDocument(currentDoc => applyOperation(currentDoc, op))
        // storing op in pending queue and waiting for their ack
        pendingOperationsRef.current.set(
          op.id,
          op
        )
        socket.emit("doc-op", {
          documentId: docId.current,
          operation: op
        })
        return;
      }
      
      if (e.key == "Backspace") {
        sequence.current++;
        const operationalId = `${actorId.current}:${sequence.current}`;
        const cursorPos = textRef.current.selectionStart;
        const targetToDelete = getCharacterBeforeFunction(cursorPos);
        if (!targetToDelete) return;
        const op = {
          id: operationalId,
          actorId: actorId.current,
          type:"delete",
          targetId: targetToDelete.id
        }
        cursorPosRef.current = cursorPos-1;
        setDocument(currentDoc => applyOperation(currentDoc, op));
        // storing op in pending queue and waiting for their ack
        pendingOperationsRef.current.set(
          op.id,
          op
        )
        socket.emit("doc-op", {
          documentId: docId.current,
          operation: op
        })
      }
    }

    return (
      <div>
        <h1></h1>
        {docs.map((key, id)=>{
          return (
            <button onClick={()=>joinDocButton(key)}>Join room {key}</button>
          )
        })}
        {openTextArea ? 
        <div>
          <textarea
          ref={textRef}
          value={getDocumentText()}
          onKeyDown={handleKeyDown}
          style={{
            width: "100%",
            height: "500px"
          }}
        />
        </div> : <></>}
        
      </div>
    );
  }

  export default App;