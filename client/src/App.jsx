import { useEffect } from "react";
import { use } from "react";
import { useRef } from "react";
import { useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";

function App() {
  const [messages, setMessages] = useState([]);
  
  const [input, setInput] = useState("");
  
  const [onlineUsers, setOnlineUsers] = useState(0);

  const [groups, setGroups] = useState([]);
  
  const socketRef = useRef(null);
  
  const [name, setName] = useState("Guest");

  const [groupId, setGroupId] = useState("");

  const joinGroup = (groupId) => {
    setGroupId(groupId);
    // e.preventDefault();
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

    socket.on("online-presence", (data) => {
      console.log("D: ", data);
      setOnlineUsers(data.count)
    })
  }


useEffect(() => {
  const getGroup = async () => {
    const resp = await axios.get("http://localhost:8000/api/group");

    console.log("RESP : ", resp.data.data);
    setGroups(resp.data.data);
  }

  getGroup();
}, [])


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
        
        socketRef.current.on("online-presence", (data) => {
            setOnlineUsers(data.count);
        })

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
      <div className="app">
  <div className="sidebar">
    <h2>Groups</h2>

    {groups.map((group) => (
      <div className="group-card" onClick={()=> joinGroup(group._id)} key={group._id}>
        {group.title}
      </div>
    ))}
    <div>+</div>
  </div>

  <div className="chat-container">
    <div className="chat-header">
      <h2>Syncly</h2>
      <span>Online: {onlineUsers}</span>
    </div>

    <div className="messages">
      {messages.map((m, i) => (
        <p key={i}>
          <b>{m.senderId}:</b> {m.message}
        </p>
      ))}
    </div>

    <div className="message-input">
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <button onClick={sendMessage}>Send</button>
    </div>

    <form className="controls">
      <input
        placeholder="Name"
        onChange={(e) => setName(e.target.value)}
      />

      <button type="submit" onClick={joinGroup}>
        Join
      </button>

      <button type="button" onClick={exitGroup}>
        Exit
      </button>

      <button type="button" onClick={changeName}>
        Change Name
      </button>
    </form>
  </div>
</div>
    )
}

export default App;