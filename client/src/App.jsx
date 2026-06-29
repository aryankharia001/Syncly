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

          if (op.type === "insert") {
             newDoc.splice(op.pos, 0, {
              id:crypto.randomUUID(),
              char:op.character
          })
          }
    
          if (op.type === "delete") {
            newDoc.splice(op.pos, 1)
          }

          return newDoc;
      })
    }


    const handleKeyDown = (e) => {
      const cursorPos = textRef.current.selectionStart;

      if (e.key.length != 1 && e.key != "Backspace") {
        return;
      }

      if (e.key.length == 1) {
        const op = {
          type: "insert",
          pos: cursorPos,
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
          pos: cursorPos-1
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