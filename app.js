import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// 👇 PASTE YOUR OWN CONFIG FROM FIREBASE HERE
const firebaseConfig = {
  apiKey: "AIzaSyDESQQVfe7hj1syHKiCA3115ZeETeOsnRM",
  authDomain: "chatbot-7db8f.firebaseapp.com",
  projectId: "chatbot-7db8f",
  appId: "1:904796041186:web:ee23fe2dc5ccd2199a13bb",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Grab page elements
const authSection = document.getElementById("auth-section");
const chatSection = document.getElementById("chat-section");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authError = document.getElementById("auth-error");
const messagesDiv = document.getElementById("messages");
const userInput = document.getElementById("user-input");
const sendBtn = document.getElementById("send-btn");
const userEmailSpan = document.getElementById("user-email");

let history = []; // remembers the conversation

// ---------- SIGN UP / LOG IN / LOG OUT ----------
document.getElementById("signup-btn").onclick = async () => {
  authError.textContent = "";
  try {
    await createUserWithEmailAndPassword(auth, emailInput.value, passwordInput.value);
  } catch (e) {
    authError.textContent = e.message.replace("Firebase: ", "");
  }
};

document.getElementById("login-btn").onclick = async () => {
  authError.textContent = "";
  try {
    await signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value);
  } catch (e) {
    authError.textContent = e.message.replace("Firebase: ", "");
  }
};

document.getElementById("logout-btn").onclick = () => signOut(auth);

// Firebase tells us whenever someone logs in or out
onAuthStateChanged(auth, (user) => {
  if (user) {
    authSection.classList.add("hidden");
    chatSection.classList.remove("hidden");
    userEmailSpan.textContent = user.email;
  } else {
    chatSection.classList.add("hidden");
    authSection.classList.remove("hidden");
    messagesDiv.innerHTML = "";
    history = [];
  }
});

// ---------- CHAT ----------
function addMessage(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.textContent = text;
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
  return div;
}

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  addMessage(text, "user");
  history.push({ role: "user", content: text });
  userInput.value = "";
  sendBtn.disabled = true;
  const thinking = addMessage("Thinking...", "bot");

  try {
    const token = await auth.currentUser.getIdToken(); // proof that we're logged in
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ messages: history }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong");

    thinking.textContent = data.reply;
    history.push({ role: "assistant", content: data.reply });
  } catch (err) {
    thinking.textContent = "⚠️ " + err.message;
  }
  sendBtn.disabled = false;
  userInput.focus();
}

sendBtn.onclick = sendMessage;
userInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendMessage();
});
