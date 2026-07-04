  import { useRef } from "react";
import { useEffect, useState } from "react";
  import { io } from "socket.io-client";

  const socket = io("http://localhost:3000");

  function App() {
    const [document, setDocument] = useState([]);
    const [openTextArea, setOpenTextArea] = useState(false);
    const [docId, setDocId] = useState("");
    const docs = ["123","124","125"];
    const actorId = useRef(crypto.randomUUID());
    const sequence = useRef(0);
    const cursorPosRef = useRef(0);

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

    const textRef = useRef(null);

    const joinDocButton = (newDocId) => {
      if (docId) {
        socket.emit("leave-doc", docId);
      }
      setDocument([]);
      socket.on("document-state", (serverDoc) => {
        setDocument(serverDoc);
      })
      socket.emit("join-doc", newDocId);
      setDocId(newDocId)
      setOpenTextArea(true);
    }

    useEffect(() => {
      if (!textRef.current) return;

      textRef.current.selectionStart = cursorPosRef.current;
      textRef.current.selectionEnd = cursorPosRef.current;
    }, [document])

    useEffect(() => {
      const handler = (data) => {
        applyOperation(data);
      }
      socket.on("doc-op", handler)

      return () => {
        socket.off("doc-op", handler)
      }
    }, [])

    const applyOperation = (op) => {
      setDocument((currentDoc) => {
          const newDoc = [...currentDoc];

          const index = newDoc.findIndex((item) => item.id === op.afterId);
          const newCharacter = {
            id: op.id,
            actorId: op.actorId,
            char: op.character,
            parentId: op.afterId,
            deleted: false
          }
          const delIndex = newDoc.findIndex((item) => item.id === op.targetId);
          
          if (op.type === "insert") {
            const parentIndex = newDoc.findIndex(item => item.id === op.afterId);
            let insertIndex = parentIndex+1;
            
            while ( insertIndex < newDoc.length && newDoc[insertIndex].parentId === op.afterId) {
              if (op.id < newDoc[insertIndex].id) {
                break;
              }
              insertIndex++;
            }

            newDoc.splice(insertIndex,0, newCharacter);
          }
          if (delIndex !== -1 && op.type === "delete") {
              newDoc[delIndex].deleted = true;
          }

          return newDoc;
      })
    }


    const handleKeyDown = (e) => {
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
        applyOperation(op);
        socket.emit("doc-op", {
          documentId: docId,
          operation: op
        })
        return;
      }
      
      if (e.key == "Backspace") {
        const cursorPos = textRef.current.selectionStart;
        const targetToDelete = getCharacterBeforeFunction(cursorPos);
        if (!targetToDelete) return;
        const op = {
          type:"delete",
          targetId: targetToDelete.id
        }
        cursorPosRef.current = cursorPos-1;
        applyOperation(op);
        socket.emit("doc-op", {
          documentId: docId,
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