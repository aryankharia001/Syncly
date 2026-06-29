  import { useRef } from "react";
import { useEffect, useState } from "react";
  import { io } from "socket.io-client";

  const socket = io("http://localhost:3000");

  function App() {
    const [content, setContent] = useState("");
    const [openTextArea, setOpenTextArea] = useState(false);
    const [docId, setDocId] = useState("");
    const docs = ["123","124","125"];

    const textRef = useRef(null);

    const joinDocButton = (newDocId) => {
      if (docId) {
        socket.emit("leave-doc", docId);
      }
      setContent("");
      socket.emit("join-doc", newDocId);
      setDocId(newDocId)
      setOpenTextArea(true);
    }

    useEffect(() => {
      socket.on("doc-update", (content) => {
        // console.log("data received : ", content);
        setContent(content);
      })

      return () => {
        socket.off("doc-update")
      }
    }, [])

    const applyOperation = (op) => {
      let newContent = content;
      
      if (op.type === "insert") {
        newContent = content.slice(0, op.pos) + op.character + content.slice(op.pos);
      }

      if (op.type === "delete") {
        newContent = content.slice(0, op.pos) + content.slice(op.pos + 1);
      }

      setContent(newContent);
    }


    const handleKeyDown = (e) => {
      const cursorPos = textRef.current.selectionStart;
      console.log("cp : ", cursorPos)

      if (e.key.length != 1 && e.key != "Backspace") {
        return;
      }

      e.preventDefault();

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
          value={content}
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