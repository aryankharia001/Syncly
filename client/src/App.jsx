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
    const lastServerSeqRef = useRef(0);




    // for reconnection 
    const [isConnected, setIsConnected] = useState(socket.connected);
    const isConnectedRef = useRef(socket.connected);

    // sending op from pending queue to server
    function flushPendingOperations() {
      for (const operation of pendingOperationsRef.current.values()) {
        socket.emit("doc-op", {
          documentId : docId.current,
          operation
        });
      }
    }

    // flush ops queue only after receiving the server ops
    useEffect(() => {
      const handler = () => {
        flushPendingOperations();
      }
      socket.on("sync-complete", handler)

      return () => {
        socket.off("sync-complete")
      }
    }, [])


    // stop sending op to server while disconnect
    // start sending op from pending operations on connect
    useEffect(() => {
      const connectHandler = () => {
        setIsConnected(true);
        isConnectedRef.current = true;
        
        if (docId.current) {
          socket.emit("join-doc", {
            docId: docId.current,
            lastServerSeq: lastServerSeqRef.current,
            isReconnect: true
          })
        }
      }

      const disconnectHandler = () => {
        setIsConnected(false);
        isConnectedRef.current = false;
      }
        
      socket.on("connect", connectHandler);
      socket.on("disconnect", disconnectHandler);

      return () => {
        socket.off("connect", connectHandler);
        socket.off("disconnect", disconnectHandler);
      }
    }, []);





    // apply all the missed ops after reconnecting
    useEffect(() => {
      const handler = (operations) => {
        setDocument(currentDoc => {
          let updatedDoc = currentDoc;

          console.log("Before replay : ", currentDoc);
          for (const operation of operations) {
            updatedDoc = applyOperation(updatedDoc, operation);
          }
          console.log("after replay : ", updatedDoc);

          return updatedDoc;
        })

        if (operations.length > 0) {
          lastServerSeqRef.current = operations[operations.length - 1].serverSeq
        }
      }

      socket.on("missed-ops", handler);

      return () => {
        socket.off("missed-ops", handler)
      }
    }, [])









    // showing document text that is not deleted
    const getDocumentText = () => {
      return document
        .filter(item => !item.deleted)
        .map((item) => item.char)
        .join("");
    }

    // getting only visible or non deleted characters in doc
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
          if (!isConnectedRef.current) return;
          flushPendingOperations();          
        }, 3000)

        return () => clearInterval(interval);
    }, [])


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
    }, []);


    // loading already typed doc to new joiners
    useEffect(() => {
      const handler = (data) => {
        setDocument(data.state);
        lastServerSeqRef.current = data.latestServerSeq;
      }

      socket.on("document-state", handler);

      return () => {
        socket.off("document-state", handler);
      }
    }, []);



    const textRef = useRef(null);


    // after join button is clicked
    const joinDocButton = (newDocId) => {

      // while joining another room, the ops are still stored in queue of previous room
      // emptying the queue so that previous room ops are not implemented to this room
      pendingOperationsRef.current.clear(); 
      lastServerSeqRef.current = 0;
      
      // leaving doc if socket is connected to a doc
      if (docId.current) {
        socket.emit("leave-doc", docId.current);
      }
      setDocument([]);
      
      docId.current = newDocId;
      socket.emit("join-doc", {
        docId : newDocId,
        lastServerSeq : lastServerSeqRef.current,
        isReconnect : lastServerSeqRef.current > 0
      });
      setOpenTextArea(true);
    }


    // text cursor position using cursor ref
    useEffect(() => {
      if (!textRef.current) return;

      textRef.current.selectionStart = cursorPosRef.current;
      textRef.current.selectionEnd = cursorPosRef.current;
    }, [document])



    // typing operations from server to client
    useEffect(() => {
      const handler = (data) => {
        // setting last received seq from server ops of other users
        lastServerSeqRef.current = Math.max(lastServerSeqRef.current, data.serverSeq)
        setDocument(currentDoc => applyOperation(currentDoc, data))
      }


      socket.on("doc-op", handler)

      return () => {
        socket.off("doc-op", handler)
      }
    }, [])


    // typing in the editor
    const handleKeyDown = (e) => {
      e.preventDefault();    // disabling default features of the browser editor

      if (e.key.length != 1 && e.key != "Backspace") {
        return;
      }
      
      // if key is any letter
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
        <h1>{isConnected ? <>connected</> : <>disconnected</>}</h1>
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