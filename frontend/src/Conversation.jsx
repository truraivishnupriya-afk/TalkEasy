import { useRef, useState } from "react";
import "./Conversation.css";

function Conversation({ language, onBack }) {
  const [partnerLanguage, setPartnerLanguage] = useState("");
  const [recording, setRecording] = useState(false);
  const [messages, setMessages] = useState([]);
  const [replyMode, setReplyMode] = useState(false);
  const [audioURL, setAudioURL] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [status, setStatus] = useState("");

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const playbackRef = useRef(null);

  const API_URL = "https://talkeasy-ziwv.onrender.com";

  // START RECORDING
  async function startRecording() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone is not supported.");
      }

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: true
        });

      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setStatus("Recording failed. Please try again.");
        setRecording(false);
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(
          chunksRef.current,
          {
            type: recorder.mimeType || "audio/webm"
          }
        );

        if (audioURL) {
          URL.revokeObjectURL(audioURL);
        }

        const newAudioURL =
          URL.createObjectURL(audioBlob);

        setAudioURL(newAudioURL);

        stream.getTracks().forEach((track) =>
          track.stop()
        );

        streamRef.current = null;

        sendAudio(audioBlob);
      };

      recorder.start();

      setRecording(true);
      setStatus("Listening...");

    } catch (error) {
      if (streamRef.current) {
        streamRef.current
          .getTracks()
          .forEach((track) => track.stop());
      }

      setStatus(
        "Microphone error. Please allow permission and check your microphone."
      );
    }
  }

  // STOP RECORDING
  function stopRecording() {
    if (
      recorderRef.current &&
      recorderRef.current.state !== "inactive"
    ) {
      recorderRef.current.stop();

      setRecording(false);
      setLoading(true);
      setStatus("Processing your voice...");
    }
  }

  // SEND VOICE TO PYTHON BACKEND
  async function sendAudio(audioBlob) {
    const targetLanguage = replyMode
      ? partnerLanguage
      : language;

    const formData = new FormData();

    formData.append(
      "audio",
      audioBlob,
      "recording.webm"
    );

    setLoading(true);

    setStatus(
      "AI is detecting and translating the language..."
    );

    try {
      const response = await fetch(
        `${API_URL}/translate-voice?target=${encodeURIComponent(targetLanguage)}`,
        {
          method: "POST",
          body: formData
        }
      );

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(
          data.error || "Translation failed."
        );
      }

      if (
        !data.original_text ||
        !data.translated_text
      ) {
        throw new Error(
          "No clear speech detected. Please try again."
        );
      }

      if (!replyMode) {
        setPartnerLanguage(
          data.detected_language
        );
      }

      const newMessage = {
        speaker: replyMode
          ? "You"
          : "Other person",

        originalLanguage:
          data.detected_language,

        translatedLanguage:
          data.translated_language,

        original: data.original_text,
        translated: data.translated_text,

        side: replyMode ? "right" : "left"
      };

      setMessages((previous) => [
        ...previous,
        newMessage
      ]);

      setReplyMode((previous) => !previous);

      setStatus("Translation successful!");

    } catch (error) {
      setStatus(
        error.message ||
        "Unable to connect to the backend."
      );

    } finally {
      setLoading(false);
    }
  }

  // LISTEN USING PYTHON gTTS
  async function listenToTranslation(message) {
    setVoiceLoading(true);
    setStatus("Generating voice...");

    try {
      if (playbackRef.current) {
        playbackRef.current.pause();
        playbackRef.current.currentTime = 0;

        URL.revokeObjectURL(
          playbackRef.current.src
        );

        playbackRef.current = null;
      }

      const response = await fetch(
        `${API_URL}/text-to-speech`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            text: message.translated,
            language:
              message.translatedLanguage
          })
        }
      );

      const contentType =
        response.headers.get("content-type") || "";

      if (!response.ok) {
        if (contentType.includes("application/json")) {
          const data = await response.json();

          throw new Error(
            data.error || "Voice generation failed."
          );
        }

        throw new Error(
          "Voice generation failed."
        );
      }

      if (!contentType.includes("audio")) {
        throw new Error(
          "Backend did not return audio."
        );
      }

      const audioBlob = await response.blob();

      const voiceURL =
        URL.createObjectURL(audioBlob);

      const audio = new Audio(voiceURL);

      playbackRef.current = audio;

      // Normal speaking speed
      audio.playbackRate = 1;

      audio.onended = () => {
        URL.revokeObjectURL(voiceURL);

        if (playbackRef.current === audio) {
          playbackRef.current = null;
          setStatus("Voice playback completed.");
        }
      };

      await audio.play();

      setStatus(
        `Playing ${message.translatedLanguage} translation...`
      );

    } catch (error) {
      setStatus(
        error.message ||
        "Unable to play translated voice."
      );

    } finally {
      setVoiceLoading(false);
    }
  }

  // RESET CONVERSATION
  function resetConversation() {
    if (playbackRef.current) {
      playbackRef.current.pause();

      URL.revokeObjectURL(
        playbackRef.current.src
      );

      playbackRef.current = null;
    }

    if (audioURL) {
      URL.revokeObjectURL(audioURL);
    }

    setPartnerLanguage("");
    setMessages([]);
    setReplyMode(false);
    setAudioURL("");
    setStatus("");
  }

  return (
    <div className="conversation-page">

      <div className="conversation-card">

        <div className="conversation-header">

          <button
            className="back-button"
            onClick={onBack}
          >
            â†
          </button>

          <div>
            <h2>
              Talk<span>Easy</span>
            </h2>

            <p>Two-way voice conversation</p>
          </div>

        </div>

        {/* LANGUAGE INFORMATION */}

        <div className="language-info">

          <div>
            <small>Your language</small>
            <strong>{language}</strong>
          </div>

          <span className="language-arrow">
            â‡„
          </span>

          <div>
            <small>
              Other person's language
            </small>

            <strong>
              {partnerLanguage ||
                "Not detected yet"}
            </strong>
          </div>

        </div>

        {/* CHAT SECTION */}

        <div className="chat-area">

          {messages.length === 0 && (

            <div className="empty-chat">

              <div className="chat-icon">
                ðŸ’¬
              </div>

              <h3>
                Start your conversation
              </h3>

              <p>
                Ask the other person to speak.
              </p>

              <p>
                TalkEasy will automatically
                detect their language and
                translate it into {language}.
              </p>

            </div>

          )}

          {messages.map((message, index) => (

            <div
              key={index}
              className={`message ${message.side}`}
            >

              <div className="message-speaker">
                {message.speaker}
              </div>

              <small>
                Detected language:
                {" "}
                {message.originalLanguage}
              </small>

              <p>{message.original}</p>

              <div className="translation-label">

                â†“ {message.originalLanguage}
                {" â†’ "}
                {message.translatedLanguage}

              </div>

              <div className="translated-text">

                <strong>
                  {message.translated}
                </strong>

                <small>
                  Translated to
                  {" "}
                  {message.translatedLanguage}
                </small>

                <button
                  className="listen-button"
                  onClick={() =>
                    listenToTranslation(message)
                  }
                  disabled={voiceLoading}
                >
                  {voiceLoading
                    ? "Generating voice..."
                    : "ðŸ”Š Listen to translation"}
                </button>

              </div>

            </div>

          ))}

        </div>

        {/* MICROPHONE SECTION */}

        <div className="recording-section">

          <p className="speaker-status">

            {replyMode
              ? "Your turn to reply"
              : "Other person's turn to speak"}

          </p>

          <button
            className={`microphone-button ${
              recording ? "recording" : ""
            }`}
            onClick={
              recording
                ? stopRecording
                : startRecording
            }
            disabled={loading}
          >

            {recording ? "â¹" : "ðŸŽ™ï¸"}

          </button>

          <p className="recording-status">

            {recording
              ? "Listening... Tap to stop"
              : "Tap to speak"}

          </p>

          {audioURL && (

            <audio
              controls
              src={audioURL}
            />

          )}

          {status && <p>{status}</p>}

          <button
            className="demo-button"
            onClick={resetConversation}
            disabled={recording || loading}
          >
            Start new conversation
          </button>

        </div>

      </div>

    </div>
  );
}

export default Conversation;
