from dotenv import load_dotenv
load_dotenv()
import uvicorn
import socketio
from fastapi import FastAPI
from routes import workflow_route
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sio = socketio.AsyncServer(cors_allowed_origins='*', async_mode='asgi')
socket_app = socketio.ASGIApp(sio, app)

app.include_router(
    router=workflow_route.router,
    prefix='/api/workflow'
)

@app.get("/")
def root():
    return {"message": "FastAPI + Socket.IO Server"}

@sio.on("connect")
async def connect(sid, environ):
    print(f"New Client Connected with ID: {sid}")

@sio.on("disconnect")
async def disconnect(sid):
    print(f"Client Disconnected: {sid}")
    

if __name__ == "__main__":
    uvicorn.run("server:socket_app", host="0.0.0.0", port=8000, reload=True)
