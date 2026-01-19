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
    
    // 1. 上屏用户的消息
    const userMsg = input
    setMessages(prev => [...prev, { role: 'user', content: userMsg }])
    setInput("")
    setIsLoading(true)

    try {
      // 2. 预先放一个空的 AI 消息占位
      setMessages(prev => [...prev, { role: 'ai', content: '' }])

      // 3. 发送给 Python 后端
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg })
      })

      // 4. 处理流式数据 (打字机效果)
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          
          const chunk = decoder.decode(value, { stream: true })
          
          // 更新最后一条 AI 消息的内容
          setMessages(prev => {
            const newMsgs = [...prev]
            const lastMsg = newMsgs[newMsgs.length - 1]
            lastMsg.content += chunk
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