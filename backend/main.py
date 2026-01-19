# backend/main.py
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import requests
import json

app = FastAPI()

# 允许 React 访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 配置 Ollama 地址 (Docker 默认端口)
OLLAMA_API_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:32b"  # ⚠️ 确保这个名字和你 docker list 里的一样

@app.get("/")
def read_root():
    return {"status": "Jarvis Backend is Running"}

@app.get("/api/ping")
def ping_system():
    """
    前端点击 'Ping System' 按钮时会调用这个接口
    """
    # 模拟 0.5 秒的处理延迟，让界面感觉像是在“连接中”
    time.sleep(0.5)
    
    return {
        "message": "PONG: System functional",
        "gpu": "RTX 5090 [READY]",
        "location": "Sunnyvale, CA",
        "status": "Online"
    }

@app.post("/api/chat")
async def chat(request: Request):
    # 1. 获取前端发来的用户问题
    data = await request.json()
    user_prompt = data.get("prompt", "")
    print(f"收到提问: {user_prompt}")

    # 2. 定义流式生成函数 (像水管一样接力)
    def generate_stream():
        payload = {
            "model": MODEL_NAME,
            "prompt": user_prompt,
            "stream": True  # 开启流式
        }
        
        try:
            # 发请求给 Ollama
            with requests.post(OLLAMA_API_URL, json=payload, stream=True) as response:
                for line in response.iter_lines():
                    if line:
                        try:
                            # 解析 Ollama 的 JSON 响应
                            json_obj = json.loads(line.decode('utf-8'))
                            #print(f"Received chunk: {json_obj}")  # 调试输出
                            # 提取由于 response 字段里的文本
                            if "response" in json_obj:
                                chunk = json_obj["response"]
                                # 🟢 新增：在终端打印当前生成的字，end="" 不换行，flush=True 强制刷新缓冲区
                                print(chunk, end="", flush=True)
                                # print("-------------------")  # 换行，表示一次完整回答结束
                                yield chunk
                        except json.JSONDecodeError:
                            pass
            print("\n-------------------")  # 换行，表示一次完整回答结束
        except Exception as e:
            yield f"Error: 无法连接 Ollama ({str(e)})"

    # 3. 返回流式响应给 React
    return StreamingResponse(generate_stream(), media_type="text/plain")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)