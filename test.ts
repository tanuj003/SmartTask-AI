async function run() {
  const res = await fetch("http://localhost:3000/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      message: "Hello again", 
      history: [{ role: "user", parts: [{ text: "Hi" }] }] 
    })
  });
  const data = await res.json();
  console.log(data);
}
run();
