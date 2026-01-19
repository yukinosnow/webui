import { useState } from 'react'
import './App.css'

function App() {
  const [messages, setMessages] = useState<{role: string, content: string}[]>([
    { role: 'ai', content: 'J.A.R.V.I.S. Online. 等待指令...' }
  ])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return
    
    const userMsg = input
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setInput("")
    setIsLoading(true)

    try {
      // 先放一个空的 AI 消息
      setMessages(prev => [...prev, { role: 'ai', content: '' }])

      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg })
      })

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      
      // 🟢 关键修改：定义一个本地变量来累积完整的回答
      let fullResponse = ""

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          
          const chunk = decoder.decode(value, { stream: true })
          
          // 1. 先更新本地变量 (这个变量不会受 React 渲染影响)
          fullResponse += chunk
          //console.log("Received chunk:", chunk);
          //console.log("Full response so far:", fullResponse);
          
          // 2. 暴力覆盖：告诉 React "最后一条消息的内容就是 fullResponse"
          // 这样由于 React StrictMode 导致的重复执行也不会造成重复文字了
          setMessages(prev => {
            const newMsgs = [...prev]
            //console.log("Updating message list with full response:", newMsgs);
            // 修改最后一条消息
            newMsgs[newMsgs.length - 1] = { 
                ...newMsgs[newMsgs.length - 1], 
                content: fullResponse 
            }
            return newMsgs
          })
        }
      }

    } catch (error) {
      console.error(error)
      setMessages(prev => [...prev, { role: 'ai', content: '❌ Error: 连接中枢失败' }])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h1 style={{ color: '#58a6ff', textAlign: 'center' }}>J.A.R.V.I.S. HUB</h1>
      
      {/* 聊天记录区域 */}
      <div style={{ 
        border: '1px solid #30363d', 
        height: '500px', 
        overflowY: 'auto', 
        padding: '20px', 
        borderRadius: '12px',
        background: '#0d1117',
        display: 'flex',
        flexDirection: 'column',
        gap: '15px'
      }}>
        {messages.map((msg, idx) => (
          <div key={idx} style={{ 
            alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '80%',
            padding: '12px 16px',
            borderRadius: '12px',
            background: msg.role === 'user' ? '#1f6feb' : '#161b22',
            border: msg.role === 'ai' ? '1px solid #30363d' : 'none',
            color: '#e6edf3',
            whiteSpace: 'pre-wrap', // 保留换行格式
            textAlign: 'left'
          }}>
            <strong style={{ display: 'block', fontSize: '0.8em', marginBottom: '5px', opacity: 0.7 }}>
              {msg.role === 'user' ? 'COMMANDER' : 'JARVIS'}
            </strong>
            {msg.content}
          </div>
        ))}
      </div>

      {/* 输入框区域 */}
      <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
        <input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="输入指令..."
          style={{ 
            flex: 1, 
            padding: '15px', 
            borderRadius: '8px', 
            border: '1px solid #30363d', 
            background: '#0d1117', 
            color: 'white',
            outline: 'none'
          }}
        />
        <button 
          onClick={sendMessage}
          disabled={isLoading}
          style={{ 
            padding: '0 30px', 
            background: isLoading ? '#30363d' : '#238636',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: isLoading ? 'not-allowed' : 'pointer'
          }}
        >
          {isLoading ? '...' : 'SEND'}
        </button>
      </div>
    </div>
  )
}

export default App