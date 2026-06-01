import { useEffect } from "react";
import { use } from "react";
import { useRef } from "react";
import { useState } from "react";
import { io } from "socket.io-client";

function App() {
  const [messages, setMessages] = useState([]);
  
  const [input, setInput] = useState("");
  
  const groupId = "grp1";
  
  const socketRef = useRef(null);
  
  const [name, setName] = useState("Guest");


  const joinGroup = (e) => {
    e.preventDefault();
    if (!name) {
      return;
    }

    
    if (socketRef.current?.connected) {
      console.log("Already connected");
      return;
    }
    const socket = io("http://localhost:8000");
    
    socket.on("chat-history", (history) => {
      setMessages(history);
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("user joined");
      socket.emit("join-grp", {
        groupId,
        name
      })
    })

    socket.on("msg", (data) => {
      console.log("MSG DATA FRONT : ", data);
      setMessages((prev) => [...prev, data]);
    })
    
    socket.on("user-joined", (data) => {
      setMessages((prev) => [...prev, data]);
    })

    socket.on("msg-error", (data) => {
      alert(data.message)
    })
  }




    const sendMessage = () => {
      if (!input.trim()) return;

      socketRef.current.emit("msg", {
        groupId,
        message: input
      })

      setInput("");
    }

    const exitGroup = () => {
        socketRef.current.emit("leave-grp", {groupId})

        setMessages([])
        
        socketRef.current.on("user-left", (data) => {
          setMessages((prev) => [...prev, data])
        })
    }

    const changeName = () => {
      if (!socketRef.current.connected) {
        return;
      }
      socketRef.current.emit("change-name", {
        name: name
      })
    }

    return (
      <div>
        <div>

          {messages.map((m, i) => (
            <p key={i}>
              <b>{m.senderId} : </b> {m.message}
            </p>
          ))}
        </div>

        <input 
           value={input}
           onChange={(e) => setInput(e.target.value)}
        />

        <button onClick={sendMessage}>
          Send
        </button>

        <div>
        <form>
            <input placeholder='Name' id='name' onChange={(e) => setName(e.target.value)}/>
            <button type="submit" onClick={joinGroup}>submit</button>
            <button type="button" onClick={exitGroup}>Exit</button>
            <button type="button" onClick={changeName}>Change Name</button>
          </form>
    </div>

      </div>
    )
}

export default App;