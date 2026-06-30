  import { useRef } from "react";
import { useEffect, useState } from "react";
  import { io } from "socket.io-client";

  const socket = io("http://localhost:3000");

  function App() {
    const [document, setDocument] = useState([]);
    const [openTextArea, setOpenTextArea] = useState(false);
    const [docId, setDocId] = useState("");
    const docs = ["123","124","125"];

    const getDocumentText = () => {
      return document.map((item) => item.char).join("");
    }

    const textRef = useRef(null);

    const joinDocButton = (newDocId) => {
      if (docId) {
        socket.emit("leave-doc", docId);
      }
      setDocument([]);
      socket.emit("join-doc", newDocId);
      setDocId(newDocId)
      setOpenTextArea(true);
    }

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
            char: op.character
          }

          if (op.afterId == null) {
            newDoc.splice(0,0, newCharacter);
          }
          else {
            newDoc.splice(index+1, 0, newCharacter);
          }
    
          if (op.type === "delete") {
            newDoc.splice(index, 1)
          }

          return newDoc;
      })
    }


    const handleKeyDown = (e) => {
      const cursorPos = textRef.current.selectionStart;
      const previousCharacter = document[cursorPos-1];
      if (e.key.length != 1 && e.key != "Backspace") {
        return;
      }
      console.log("cursor:", textRef.current.selectionStart);
console.log("document:", document.map(x => x.char).join(""));
console.log("previous:", previousCharacter);

      if (e.key.length == 1) {
        const op = {
          type: "insert",
          id:crypto.randomUUID(),
          afterId: previousCharacter?.id ?? null,
          character: e.key
        }

        applyOperation(op);
        socket.emit("doc-op", {
          documentId: docId,
          operation: op
        })
        return;
      }
      
      if (e.key == "Backspace") {
        const op = {
          type:"delete",
          afterId: previousCharacter?.id ?? null
        }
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