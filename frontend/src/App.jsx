import { useState } from "react";
import "./App.css";
import Conversation from "./Conversation";

function App() {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [page, setPage] = useState("login");
  const [language, setLanguage] = useState("");
  const [search, setSearch] = useState("");

  const languages = [
    { name: "Telugu", native: "తెలుగు", icon: "అ" },
    { name: "English", native: "English", icon: "A" },
    { name: "Hindi", native: "हिन्दी", icon: "अ" },
    { name: "Marathi", native: "मराठी", icon: "म" },
    { name: "Tamil", native: "தமிழ்", icon: "அ" },
    { name: "Kannada", native: "ಕನ್ನಡ", icon: "ಕ" },
    { name: "Malayalam", native: "മലയാളം", icon: "അ" },
    { name: "Bengali", native: "বাংলা", icon: "ব" },
    { name: "Gujarati", native: "ગુજરાતી", icon: "અ" },
    { name: "Punjabi", native: "ਪੰਜਾਬੀ", icon: "ਪ" },
    { name: "Urdu", native: "اردو", icon: "ا" },
    { name: "Odia", native: "ଓଡ଼ିଆ", icon: "ଅ" }
  ];

  const filteredLanguages = languages.filter((item) =>
    `${item.name} ${item.native} ${item.icon}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function handleSubmit(event) {
    event.preventDefault();

    if (!email || !password || (isSignup && !name)) {
      alert("Please fill in all the details!");
      return;
    }

    if (password.length < 6) {
      alert("Password must contain at least 6 characters.");
      return;
    }

    if (isSignup) {
      alert("Signup successful! Please login.");
      setIsSignup(false);
      setPassword("");
      setShowPassword(false);
    } else {
      setPage("language");
    }
  }

  function handleContinue() {
    if (!language) {
      alert("Please select your preferred language.");
      return;
    }

    setPage("conversation");
  }

  // Conversation page

  if (page === "conversation") {
    return (
      <Conversation
        language={language}
        onBack={() => setPage("language")}
      />
    );
  }

  // Language selection page

  if (page === "language") {
    return (
      <div className="login-page">

        <div className="login-card language-card">

          <h1>
            Talk<span>Easy</span>
          </h1>

          <h2>Choose Your Language</h2>

          <p>
            Select the language you want to receive
            translations in.
          </p>

          <input
            type="text"
            placeholder="Search your language..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />

          <div className="language-grid">

            {filteredLanguages.map((item) => (

              <button
                key={item.name}
                type="button"
                className={`language-option ${
                  language === item.name ? "selected" : ""
                }`}
                onClick={() => setLanguage(item.name)}
              >

                <span className="language-icon">
                  {item.icon}
                </span>

                <strong>{item.native}</strong>

                <small>{item.name}</small>

              </button>

            ))}

          </div>

          {filteredLanguages.length === 0 && (
            <p>No matching language found.</p>
          )}

          <p className="selected-language">
            Selected: {language || "None"}
          </p>

          <button
            type="button"
            className="submit-button"
            onClick={handleContinue}
          >
            Continue
          </button>

        </div>

      </div>
    );
  }

  // Login and signup page

  return (
    <div className="login-page">

      <div className="login-card">

        <h1>
          Talk<span>Easy</span>
        </h1>

        <p className="tagline">
          Speak freely. Understand everyone.
        </p>

        <h2>
          {isSignup ? "Create Account" : "Welcome Back!"}
        </h2>

        <p>
          {isSignup
            ? "Start your journey with Talk Easy"
            : "Login to continue your conversation"}
        </p>

        <form onSubmit={handleSubmit}>

          {isSignup && (

            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
            />

          )}

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
          />

          <div className="password-box">

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />

            <button
              type="button"
              className="eye-button"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword ? "🙈" : "👁"}
            </button>

          </div>

          <button
            type="submit"
            className="submit-button"
          >
            {isSignup ? "Sign Up" : "Login"}
          </button>

        </form>

        <p>

          {isSignup
            ? "Already have an account? "
            : "Don't have an account? "}

          <a
            href="#"
            onClick={(event) => {
              event.preventDefault();
              setIsSignup(!isSignup);
              setPassword("");
              setShowPassword(false);
            }}
          >
            {isSignup ? "Login" : "Sign Up"}
          </a>

        </p>

      </div>

    </div>
  );
}

export default App;