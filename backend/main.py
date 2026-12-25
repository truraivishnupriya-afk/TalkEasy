from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse

from google import genai
from google.genai import types

from dotenv import load_dotenv
from pydantic import BaseModel
from pathlib import Path
from gtts import gTTS

from io import BytesIO
import os


# Load environment variables
load_dotenv(Path(__file__).parent / ".env")

API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=API_KEY) if API_KEY else None


# Create FastAPI application
app = FastAPI(title="TalkEasy Backend")


# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://talk-easy-blush.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Translation response structure
class TranslationResult(BaseModel):
    detected_language: str
    original_text: str
    translated_language: str
    translated_text: str


# Voice generation request structure
class SpeechRequest(BaseModel):
    text: str
    language: str


# Supported voice languages
LANGUAGE_CODES = {
    "english": "en",
    "telugu": "te",
    "hindi": "hi",
    "marathi": "mr",
    "tamil": "ta",
    "kannada": "kn",
    "malayalam": "ml",
    "bengali": "bn",
    "gujarati": "gu",
    "punjabi": "pa",
    "urdu": "ur"
}


# Home route
@app.get("/")
def home():
    return {
        "message": "TalkEasy backend is running successfully"
    }


# Voice detection and translation
@app.post("/translate-voice")
async def translate_voice(
    audio: UploadFile = File(...),
    target: str = "English"
):
    try:
        if client is None:
            raise ValueError(
                "GEMINI_API_KEY is missing in the .env file."
            )

        audio_bytes = await audio.read()

        if not audio_bytes:
            raise ValueError("No audio was received.")

        content_type = audio.content_type or "audio/webm"

        prompt = f"""
        Listen carefully to the attached audio.

        1. Detect the language spoken.
        2. Transcribe the original speech accurately.
        3. Translate the speech into {target}.
        4. Identify the detected language by its full English name.

        If the audio is unclear, return empty strings
        for original_text and translated_text.

        Do not invent speech or translation.
        """

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=[
                prompt,
                types.Part.from_bytes(
                    data=audio_bytes,
                    mime_type=content_type
                )
            ],
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=TranslationResult
            )
        )

        result = TranslationResult.model_validate_json(
            response.text
        )

        return result.model_dump()

    except Exception as error:
        print("Translation error:", str(error))

        return JSONResponse(
            status_code=500,
            content={"error": str(error)}
        )


# Convert translated text into natural speech
@app.post("/text-to-speech")
async def text_to_speech(request: SpeechRequest):
    try:
        if not request.text.strip():
            raise ValueError("No text available for speech.")

        language_name = request.language.strip().lower()

        language_code = LANGUAGE_CODES.get(
            language_name,
            language_name
        )

        if language_code not in LANGUAGE_CODES.values():
            raise ValueError(
                f"Voice is not supported for {request.language}."
            )

        audio_buffer = BytesIO()

        tts = gTTS(
            text=request.text,
            lang=language_code,
            slow=False
        )

        tts.write_to_fp(audio_buffer)

        audio_buffer.seek(0)

        return StreamingResponse(
            audio_buffer,
            media_type="audio/mpeg"
        )

    except Exception as error:
        print("Voice error:", str(error))

        return JSONResponse(
            status_code=500,
            content={"error": str(error)}
        )

