const API = "http://127.0.0.1:8000";
const $ = (id) => document.getElementById(id);
let currentAudioUrl = null;

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((tab) =>
      tab.classList.toggle("active", tab === button)
    );
    document.querySelectorAll(".panel").forEach((panel) =>
      panel.classList.toggle("active", panel.id === button.dataset.tab)
    );
  });
});

$("textInput").addEventListener("input", () => {
  $("charCount").textContent = `${$("textInput").value.length} / 2000`;
});

$("generateBtn").addEventListener("click", async () => {
  const text = $("textInput").value.trim();
  if (!text) {
    $("ttsStatus").textContent = "Please enter some text.";
    return;
  }

  const button = $("generateBtn");
  button.disabled = true;
  button.textContent = "Generating...";
  $("ttsStatus").textContent = "Generating speech. First use may download model files.";
  $("audioResult").hidden = true;

  try {
    const response = await fetch(`${API}/api/tts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.detail || `Request failed (${response.status})`);
    }

    const blob = await response.blob();
    if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = URL.createObjectURL(blob);
    $("audioPlayer").src = currentAudioUrl;
    $("downloadLink").href = currentAudioUrl;
    $("audioResult").hidden = false;
    $("ttsStatus").textContent = "Speech generated successfully.";
  } catch (error) {
    $("ttsStatus").textContent = `Error: ${error.message}. Check that FastAPI is running at ${API}.`;
  } finally {
    button.disabled = false;
    button.textContent = "Generate Audio";
  }
});

$("transcribeBtn").addEventListener("click", async () => {
  const file = $("audioInput").files[0];
  if (!file) {
    $("sttStatus").textContent = "Please select an audio file.";
    return;
  }
  if (file.size > 25 * 1024 * 1024) {
    $("sttStatus").textContent = "Maximum file size is 25 MB.";
    return;
  }

  const button = $("transcribeBtn");
  button.disabled = true;
  button.textContent = "Transcribing...";
  $("sttStatus").textContent = "Transcribing audio. Please wait.";
  $("transcriptResult").hidden = true;

  try {
    const form = new FormData();
    form.append("audio", file);
    const response = await fetch(`${API}/api/stt`, { method: "POST", body: form });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(detail.detail || `Request failed (${response.status})`);
    }
    const result = await response.json();
    $("transcript").value = result.text;
    $("language").textContent = `Detected language: ${result.language}`;
    $("transcriptResult").hidden = false;
    $("sttStatus").textContent = "Transcription complete.";
  } catch (error) {
    $("sttStatus").textContent = `Error: ${error.message}. Check that FastAPI is running at ${API}.`;
  } finally {
    button.disabled = false;
    button.textContent = "Transcribe Audio";
  }
});

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("transcript").value);
    $("sttStatus").textContent = "Transcript copied.";
  } catch {
    $("sttStatus").textContent = "Copy failed. Select the transcript and copy it manually.";
  }
});
