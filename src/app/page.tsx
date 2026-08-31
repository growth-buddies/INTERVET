"use client";

import { useEffect, useRef, useState } from "react";

type SituationResult = {
  understanding: string;
  questions: string[];
};

type Answer = {
  question: string;
  answer: string;
};

type CharacterType = "male" | "female";

type Screen =
  | "home"
  | "question"
  | "review"
  | "character"
  | "practice"
  | "uploadResult"
  | "uploadResultDetails"
  | "resultOverview"
  | "resultDetails";

type Conversation = {
  role: "interviewer" | "user";
  text: string;
};

type Emotion =
  | "neutral"
  | "friendly"
  | "curious"
  | "supportive"
  | "encouraging"
  | "impressed"
  | "thoughtful"
  | "serious"
  | "challenging";

type Tone =
  | "warm"
  | "professional"
  | "calm"
  | "encouraging"
  | "curious"
  | "serious";

type NextAction =
  | "ask"
  | "follow_up"
  | "clarify"
  | "encourage"
  | "challenge"
  | "complete";

type InterviewResponse = {
  response: string;
  emotion: Emotion;
  tone: Tone;
  nextAction: NextAction;
  isComplete: boolean;
};

type AttentionStatus =
  | "camera_off"
  | "detecting"
  | "focused"
  | "looking_away"
  | "no_face";

type CameraAnalysis = {
  cameraOn: boolean;
  faceDetected: boolean;
  attentionStatus: AttentionStatus;
  lookingAwayDuration: number;
  warning: string;
};

type VideoIssue = {
  title: string;
  severity: "high" | "medium" | "low";
  description: string;
  recommendation: string;
  timestamp?: number;
  image?: string;
  evidenceImage?: string;
  whatHappened?: string;
  whyItMatters?: string;
  howToImprove?: string;
  expectedDescription?: string;
};

type VideoObservation = {
  title: string;
  description?: string;
  whatHappened?: string;
  whyItMatters?: string;
  howToImprove?: string;
  expectedDescription?: string;
  timestamp?: number;
  evidenceImage?: string;
  image?: string;
  annotatedFrame?: string;
};

type UploadedVideoResult = {
  overallScore: number;
  confidence: number;
  bodyLanguage: number;
  posture: number;
  eyeContact: number;
  facialExpression: number;
  communication: number;
  headMovement: number;
  handGestures: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  observations: VideoObservation[];
  issues: VideoIssue[];
  evidenceImages: string[];
  metrics?: {
    posture?: number;
    bodyLanguage?: number;
    confidence?: number;
    eyeContact?: number;
    facialExpression?: number;
    communication?: number;
    headMovement?: number;
    handGestures?: number;
  };
};

type InterviewResult = {
  overall: number;
  confidence: number;
  bodyLanguage: number;
  posture: number;
  eyeContact: number;
  facialExpression: number;
  communication: number;
  headMovement?: number;
  handGestures?: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  issues: VideoIssue[];
};

type SpeechRecognitionAlternative = {
  transcript: string;
};

type SpeechRecognitionResult = {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
};

type SpeechRecognitionEvent = {
  results: ArrayLike<SpeechRecognitionResult>;
};

type SpeechRecognitionInstance = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

const BACKEND_URL = "http://127.0.0.1:8000";

function resolveBackendAssetUrl(value?: string) {
  if (!value) return "";
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  return `${BACKEND_URL}${value.startsWith("/") ? "" : "/"}${value}`;
}

function formatTimestamp(seconds?: number) {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) {
    return "";
  }
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const remaining = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("home");
  const [situation, setSituation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SituationResult | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<CharacterType | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [conversation, setConversation] = useState<Conversation[]>([]);
  const [practiceQuestion, setPracticeQuestion] = useState(0);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [interviewTimeExpired, setInterviewTimeExpired] = useState(false);
  const [interviewSeconds, setInterviewSeconds] = useState(60);
  const [interviewCompleted, setInterviewCompleted] = useState(false);
  const [interviewerEmotion, setInterviewerEmotion] = useState<Emotion>("friendly");
  const [interviewerTone, setInterviewerTone] = useState<Tone>("warm");
  const [nextAction, setNextAction] = useState<NextAction>("ask");
  const [attentionStatus, setAttentionStatus] = useState<AttentionStatus>("camera_off");
  const [attentionWarning, setAttentionWarning] = useState("");
  const [interviewResult, setInterviewResult] = useState<InterviewResult | null>(null);
  const [uploadedVideoResult, setUploadedVideoResult] = useState<UploadedVideoResult | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<File | null>(null);
  const [uploadedVideoPreview, setUploadedVideoPreview] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [resultAnimated, setResultAnimated] = useState(false);
  const [visibleResultItems, setVisibleResultItems] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordedVideo, setRecordedVideo] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState("");
  const [faceDetected, setFaceDetected] = useState(false);
  const [lookingAwayDuration, setLookingAwayDuration] = useState(0);

  // NEW: For toggle between Prepare and Analyze
  const [showAnalyze, setShowAnalyze] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const uploadVideoRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const sessionStartedRef = useRef(false);
  const interviewCompletedRef = useRef(false);
  const interviewTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cameraAnalysisRef = useRef<CameraAnalysis>({
    cameraOn: false,
    faceDetected: false,
    attentionStatus: "camera_off",
    lookingAwayDuration: 0,
    warning: "",
  });

  // Face detection refs
  const faceLandmarkerRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef(-1);
  const isAnalyzingRef = useRef(false);
  const noFaceStartRef = useRef<number | null>(null);
  const noFaceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noFaceWarnedRef = useRef(false);
  const lookingAwayStartRef = useRef<number | null>(null);
  const lookingAwayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lookingAwayWarnedRef = useRef(false);
  const isWarningSpeakingRef = useRef(false);

  // ============================================================
  // REF SYNC
  // ============================================================

  useEffect(() => {
    sessionStartedRef.current = sessionStarted;
  }, [sessionStarted]);

  useEffect(() => {
    interviewCompletedRef.current = interviewCompleted;
  }, [interviewCompleted]);

  useEffect(() => {
    cameraAnalysisRef.current = {
      ...cameraAnalysisRef.current,
      cameraOn,
      attentionStatus,
      warning: attentionWarning,
    };
  }, [cameraOn, attentionStatus, attentionWarning]);

  useEffect(() => {
    cameraAnalysisRef.current = {
      ...cameraAnalysisRef.current,
      faceDetected,
      lookingAwayDuration,
    };
  }, [faceDetected, lookingAwayDuration]);

  // ============================================================
  // SCORE ANIMATION
  // ============================================================

  useEffect(() => {
    if (
      (screen !== "resultOverview" && screen !== "uploadResult") ||
      (!interviewResult && !uploadedVideoResult)
    ) {
      return;
    }

    const sourceScore = uploadedVideoResult?.overallScore ?? interviewResult?.overall ?? 0;

    setAnimatedScore(0);
    setResultAnimated(false);
    setVisibleResultItems(0);

    const startTimer = setTimeout(() => {
      setResultAnimated(true);
    }, 100);

    const interval = setInterval(() => {
      setAnimatedScore((current) => {
        if (current >= sourceScore) {
          clearInterval(interval);
          return sourceScore;
        }
        return current + 1;
      });
    }, 18);

    const itemTimers = [
      setTimeout(() => setVisibleResultItems(1), 400),
      setTimeout(() => setVisibleResultItems(2), 600),
      setTimeout(() => setVisibleResultItems(3), 800),
      setTimeout(() => setVisibleResultItems(4), 1000),
    ];

    return () => {
      clearTimeout(startTimer);
      clearInterval(interval);
      itemTimers.forEach(clearTimeout);
    };
  }, [screen, interviewResult, uploadedVideoResult]);

  // ============================================================
  // TIMER HELPERS
  // ============================================================

  function clearInterviewTimer() {
    if (interviewTimerRef.current) {
      clearInterval(interviewTimerRef.current);
      interviewTimerRef.current = null;
    }
  }

  function finishTimedInterview() {
    if (interviewCompletedRef.current) {
      return;
    }

    interviewCompletedRef.current = true;
    clearInterviewTimer();
    setInterviewTimeExpired(true);
    setInterviewSeconds(0);
    setInterviewCompleted(true);
    setSessionStarted(false);
    stopListening();

    const finalMessage =
      "Thank you for your time. The interview is now complete. Your performance report is ready to review.";

    setConversation((previous) => [
      ...previous,
      {
        role: "interviewer",
        text: finalMessage,
      },
    ]);

    setInterviewerEmotion("friendly");
    setInterviewerTone("warm");
    setNextAction("complete");

    speak(finalMessage, () => {
      stopCamera();
    });
  }

  // ============================================================
  // SPEECH
  // ============================================================

  function speak(text: string, onComplete?: () => void) {
    if (!("speechSynthesis" in window)) {
      setIsSpeaking(false);
      onComplete?.();
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Get available voices
    const voices = window.speechSynthesis.getVoices();
    
    // Try to find appropriate voice based on selected character
    let selectedVoice = null;
    
    if (selectedCharacter === "female") {
      // Try to find female voices
      selectedVoice = voices.find(v => 
        v.lang.startsWith('en') && 
        (v.name.toLowerCase().includes('female') || 
         v.name.includes('Google UK English Female') ||
         v.name.includes('Samantha') ||
         v.name.includes('Victoria'))
      );
    } else {
      // Try to find male voices
      selectedVoice = voices.find(v => 
        v.lang.startsWith('en') && 
        (v.name.toLowerCase().includes('male') || 
         v.name.includes('Google UK English Male') ||
         v.name.includes('Daniel') ||
         v.name.includes('Alex'))
      );
    }

    // Fallback to any English voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.startsWith('en'));
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    // Adjust pitch based on character
    utterance.pitch = selectedCharacter === "female" ? 1.1 : 0.9;
    utterance.rate = 0.95;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      onComplete?.();
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      onComplete?.();
    };

    window.speechSynthesis.speak(utterance);
  }

  // ============================================================
  // SPEECH RECOGNITION
  // ============================================================

  function startListening() {
    setError("");

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError("Speech recognition is not supported in this browser.");
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-IN";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = 0; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }

      if (screen === "practice") {
        setPracticeAnswer(transcript);
      } else {
        setAnswer(transcript);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }

  // ============================================================
  // CAMERA & FACE DETECTION
  // ============================================================

  async function initializeFaceDetection() {
    try {
      if (faceLandmarkerRef.current) {
        return true;
      }

      setAttentionStatus("detecting");

      const visionModule = await import("@mediapipe/tasks-vision");
      const { FaceLandmarker, FilesetResolver } = visionModule;

      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
      );

      const modelAssetPath =
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task";

      let faceLandmarker: any;

      try {
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      } catch {
        faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath,
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: false,
        });
      }

      faceLandmarkerRef.current = faceLandmarker;
      return true;
    } catch (error) {
      console.error("Face detection initialization error:", error);
      setAttentionWarning("Face detection could not start.");
      return false;
    }
  }

  function clearNoFaceTimer() {
    if (noFaceTimerRef.current) {
      clearTimeout(noFaceTimerRef.current);
      noFaceTimerRef.current = null;
    }
  }

  function clearLookingAwayTimer() {
    if (lookingAwayTimerRef.current) {
      clearTimeout(lookingAwayTimerRef.current);
      lookingAwayTimerRef.current = null;
    }
  }

  function startNoFaceWarningTimer() {
    if (noFaceWarnedRef.current || noFaceTimerRef.current) {
      return;
    }

    noFaceTimerRef.current = setTimeout(() => {
      noFaceTimerRef.current = null;
      if (cameraAnalysisRef.current.attentionStatus !== "no_face") {
        return;
      }

      noFaceWarnedRef.current = true;
      const warning = "I can't see you clearly. Please return to the camera.";
      setAttentionWarning(warning);

      if (!isWarningSpeakingRef.current && !isSpeaking) {
        isWarningSpeakingRef.current = true;
        speak(
          "I can't see you clearly. Please return to the camera so we can continue the interview.",
          () => {
            isWarningSpeakingRef.current = false;
          }
        );
      }
    }, 7000);
  }

  function startLookingAwayWarningTimer() {
    if (lookingAwayWarnedRef.current || lookingAwayTimerRef.current) {
      return;
    }

    lookingAwayTimerRef.current = setTimeout(() => {
      lookingAwayTimerRef.current = null;
      if (cameraAnalysisRef.current.attentionStatus !== "looking_away") {
        return;
      }

      lookingAwayWarnedRef.current = true;
      const warning = "You seem to be looking away. Please focus on the interview.";
      setAttentionWarning(warning);

      if (!isWarningSpeakingRef.current && !isSpeaking) {
        isWarningSpeakingRef.current = true;
        speak(
          "I noticed that your attention has moved away. Please focus on the interview.",
          () => {
            isWarningSpeakingRef.current = false;
          }
        );
      }
    }, 10000);
  }

  function analyzeFace() {
    if (!isAnalyzingRef.current) {
      return;
    }

    const video = videoRef.current;
    const faceLandmarker = faceLandmarkerRef.current;

    if (!video || !faceLandmarker || !streamRef.current) {
      animationFrameRef.current = requestAnimationFrame(analyzeFace);
      return;
    }

    try {
      if (video.readyState >= 2) {
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;

          const detection = faceLandmarker.detectForVideo(video, performance.now());

          const hasFace =
            Array.isArray(detection?.faceLandmarks) && detection.faceLandmarks.length > 0;

          if (!hasFace) {
            setFaceDetected(false);
            setAttentionStatus("no_face");

            clearLookingAwayTimer();
            lookingAwayStartRef.current = null;
            lookingAwayWarnedRef.current = false;

            if (noFaceStartRef.current === null) {
              noFaceStartRef.current = Date.now();
              setLookingAwayDuration(0);
              startNoFaceWarningTimer();
            }

            const duration = Math.floor((Date.now() - noFaceStartRef.current) / 1000);
            setLookingAwayDuration(duration);

            if (duration < 7) {
              setAttentionWarning(`Face temporarily lost. Waiting... ${duration}s`);
            }
          } else {
            setFaceDetected(true);
            clearNoFaceTimer();
            noFaceStartRef.current = null;
            noFaceWarnedRef.current = false;

            const landmarks = detection.faceLandmarks[0];
            const leftEye = landmarks[33];
            const rightEye = landmarks[263];
            const nose = landmarks[1];

            if (leftEye && rightEye && nose) {
              const eyeCenterX = (leftEye.x + rightEye.x) / 2;
              const eyeDistance = Math.abs(rightEye.x - leftEye.x);
              const noseOffset = Math.abs(nose.x - eyeCenterX);

              const lookingAway = eyeDistance > 0 && noseOffset / eyeDistance > 0.32;

              if (lookingAway) {
                setAttentionStatus("looking_away");

                if (lookingAwayStartRef.current === null) {
                  lookingAwayStartRef.current = Date.now();
                  startLookingAwayWarningTimer();
                }

                const duration = Math.floor((Date.now() - lookingAwayStartRef.current) / 1000);
                setLookingAwayDuration(duration);

                if (duration < 10) {
                  setAttentionWarning(`Please focus on the interview... ${duration}s`);
                }
              } else {
                clearLookingAwayTimer();
                lookingAwayStartRef.current = null;
                lookingAwayWarnedRef.current = false;
                setLookingAwayDuration(0);
                setAttentionStatus("focused");

                if (!isWarningSpeakingRef.current) {
                  setAttentionWarning("");
                }
              }
            } else {
              setAttentionStatus("focused");
              setLookingAwayDuration(0);
            }
          }

          cameraAnalysisRef.current = {
            ...cameraAnalysisRef.current,
            cameraOn: true,
            faceDetected: hasFace,
            attentionStatus: hasFace
              ? cameraAnalysisRef.current.attentionStatus
              : "no_face",
            lookingAwayDuration: cameraAnalysisRef.current.lookingAwayDuration,
            warning: attentionWarning,
          };
        }
      }
    } catch (error) {
      console.error("Face detection error:", error);
    }

    animationFrameRef.current = requestAnimationFrame(analyzeFace);
  }

  async function startCamera() {
    try {
      setError("");

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access is not supported by this browser. Please use Chrome or Edge over HTTPS or localhost."
        );
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      let stream: MediaStream;

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: true,
        });
      } catch (firstError: any) {
        if (
          firstError?.name === "NotAllowedError" ||
          firstError?.name === "PermissionDeniedError" ||
          firstError?.name === "NotReadableError"
        ) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: "user",
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } else {
          throw firstError;
        }
      }

      streamRef.current = stream;
      setCameraOn(true);
      setAttentionStatus("detecting");

      cameraAnalysisRef.current = {
        ...cameraAnalysisRef.current,
        cameraOn: true,
        faceDetected: false,
        attentionStatus: "detecting",
        warning: "",
      };

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
        try {
          await videoRef.current.play();
        } catch {
          // Browser may require the video element to settle after srcObject assignment.
        }
      }

      chunksRef.current = [];

      if (typeof MediaRecorder !== "undefined") {
        const supportedMimeTypes = [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
        ];

        const mimeType = supportedMimeTypes.find((type) => MediaRecorder.isTypeSupported(type));

        const recorder = mimeType
          ? new MediaRecorder(stream, { mimeType })
          : new MediaRecorder(stream);

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.onstop = () => {
          if (chunksRef.current.length === 0) {
            setRecording(false);
            recorderRef.current = null;
            return;
          }

          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "video/webm",
          });

          const file = new File(
            [blob],
            `interview-${Date.now()}.webm`,
            { type: blob.type || "video/webm" }
          );

          setRecordedVideo(file);
          setRecording(false);
          recorderRef.current = null;
        };

        recorder.onerror = () => {
          setRecording(false);
          setError(
            "Video recording failed. The interview can continue, but no interview recording will be available."
          );
        };

        recorderRef.current = recorder;
        recorder.start(1000);
        setRecording(true);
      }

      const faceReady = await initializeFaceDetection();
      if (faceReady) {
        isAnalyzingRef.current = true;
        lastVideoTimeRef.current = -1;
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
        animationFrameRef.current = requestAnimationFrame(analyzeFace);
      } else {
        setAttentionStatus("camera_off");
        setAttentionWarning("Camera is working, but face detection could not initialize.");
      }
    } catch (cameraError: any) {
      console.error("Camera error:", cameraError);

      setCameraOn(false);
      setRecording(false);
      setAttentionStatus("camera_off");
      isAnalyzingRef.current = false;

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const name = cameraError?.name;

      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError(
          "Camera permission was denied. Click the camera icon in the browser address bar, set Camera to Allow, then reload the page and start the interview again."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError("No camera was found on this device.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setError(
          "Your camera is already being used by another application. Close Camera, Teams, Zoom, Meet or another app using the camera and try again."
        );
      } else if (name === "SecurityError") {
        setError(
          "Camera access was blocked by browser security. Open this app on localhost or HTTPS and allow camera access."
        );
      } else {
        setError(
          cameraError instanceof Error
            ? cameraError.message
            : "Unable to access camera. Please check camera permission."
        );
      }
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  function stopCamera() {
    isAnalyzingRef.current = false;
    clearNoFaceTimer();
    clearLookingAwayTimer();

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    stopRecording();

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setCameraOn(false);
    setRecording(false);
    setAttentionStatus("camera_off");

    cameraAnalysisRef.current = {
      ...cameraAnalysisRef.current,
      cameraOn: false,
      attentionStatus: "camera_off",
    };
  }

  useEffect(() => {
    if (cameraOn && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraOn, screen]);

  // ============================================================
  // SITUATION ANALYSIS
  // ============================================================

  async function analyzeSituation() {
    if (!situation.trim() || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/situation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          situation: situation.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to analyze situation");
      }

      setResult(data);
      setCurrentQuestion(0);
      setAnswers([]);
      setAnswer("");
      setScreen("question");
    } catch (situationError) {
      setError(
        situationError instanceof Error ? situationError.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  function submitAnswer() {
    if (!answer.trim() || !result) {
      return;
    }

    const newAnswer: Answer = {
      question: result.questions[currentQuestion],
      answer: answer.trim(),
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);
    setAnswer("");

    if (currentQuestion === result.questions.length - 1) {
      setScreen("review");
    } else {
      setCurrentQuestion((previous) => previous + 1);
    }
  }

  // ============================================================
  // INTERVIEW API
  // ============================================================

  async function generateInterviewQuestions(
    currentConversation: Conversation[]
  ): Promise<InterviewResponse> {
    const response = await fetch("/api/interview", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        situation,
        conversation: currentConversation,
        preparationAnswers: answers,
        selectedCharacter,
        cameraAnalysis: cameraAnalysisRef.current,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to generate interview response");
    }

    return data;
  }

  // ============================================================
  // LIVE PRACTICE
  // ============================================================

  async function startPractice() {
    if (!selectedCharacter || loading) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      setConversation([]);
      setPracticeQuestion(0);
      setPracticeAnswer("");
      setInterviewCompleted(false);
      setInterviewTimeExpired(false);
      setInterviewSeconds(60);

      setRecordedVideo(null);

      if (videoPreview) {
        URL.revokeObjectURL(videoPreview);
      }
      setVideoPreview("");

      interviewCompletedRef.current = false;

      setInterviewerEmotion("friendly");
      setInterviewerTone("warm");
      setNextAction("ask");

      setScreen("practice");
      setSessionStarted(true);

      // Start timer
      clearInterviewTimer();
      const interviewEndTime = Date.now() + 60 * 1000;
      interviewTimerRef.current = setInterval(() => {
        const remainingMilliseconds = interviewEndTime - Date.now();
        const remainingSeconds = Math.max(0, Math.ceil(remainingMilliseconds / 1000));
        setInterviewSeconds(remainingSeconds);

        if (remainingSeconds <= 0) {
          clearInterviewTimer();
          finishTimedInterview();
        }
      }, 200);

      // Start camera
      void startCamera();

      const generated = await generateInterviewQuestions([]);

      setConversation([
        {
          role: "interviewer",
          text: generated.response,
        },
      ]);

      setInterviewerEmotion(generated.emotion);
      setInterviewerTone(generated.tone);
      setNextAction(generated.isComplete ? "ask" : generated.nextAction);
      setPracticeQuestion(1);

      setTimeout(() => {
        speak(generated.response);
      }, 400);
    } catch (practiceError) {
      setError(
        practiceError instanceof Error ? practiceError.message : "Unable to start interview"
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitPracticeAnswer() {
    const cleanAnswer = practiceAnswer.trim();

    if (!cleanAnswer || loading || interviewCompletedRef.current) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const updatedConversation: Conversation[] = [
        ...conversation,
        {
          role: "user",
          text: cleanAnswer,
        },
      ];

      setConversation(updatedConversation);
      setPracticeAnswer("");
      stopListening();

      const generated = await generateInterviewQuestions(updatedConversation);

      const finalConversation: Conversation[] = [
        ...updatedConversation,
        {
          role: "interviewer",
          text: generated.response,
        },
      ];

      setConversation(finalConversation);
      setInterviewerEmotion(generated.emotion);
      setInterviewerTone(generated.tone);
      setNextAction(generated.nextAction);

      if (generated.nextAction === "ask" || generated.isComplete) {
        setPracticeQuestion((previous) => previous + 1);
      }

      setTimeout(() => {
        speak(generated.response);
      }, 400);
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unable to continue interview"
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // UPLOADED VIDEO
  // ============================================================

  function openVideoPicker() {
    uploadVideoRef.current?.click();
  }

  function handleUploadedVideo(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("video/")) {
      setError("Please select a valid video file.");
      return;
    }

    if (uploadedVideoPreview) {
      URL.revokeObjectURL(uploadedVideoPreview);
    }

    const preview = URL.createObjectURL(file);
    setUploadedVideo(file);
    setUploadedVideoPreview(preview);
    setError("");
  }

  async function analyzeUploadedVideo() {
    if (!uploadedVideo || loading) {
      return;
    }

    setLoading(true);
    setError("");
    setUploadProgress(10);

    try {
      const formData = new FormData();
      formData.append("video", uploadedVideo);
      setUploadProgress(25);

      const response = await fetch(`${BACKEND_URL}/analyze-video`, {
        method: "POST",
        body: formData,
      });

      setUploadProgress(65);

      const contentType = response.headers.get("content-type");
      let data: any;

      if (contentType?.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || "Backend returned an invalid response.");
      }

      if (!response.ok) {
        throw new Error(data.error || data.detail || "Video analysis failed.");
      }

      // Normalize observations
      const rawObservations = Array.isArray(data.observations)
        ? data.observations
        : Array.isArray(data.issues)
        ? data.issues
        : [];

      const normalizedObservations: VideoObservation[] = rawObservations
        .filter((item: unknown) => typeof item === "object" && item !== null)
        .map((item: any) => ({
          title:
            typeof item.title === "string"
              ? item.title
              : "Video observation",
          description:
            typeof item.description === "string"
              ? item.description
              : "",
          whatHappened:
            typeof item.whatHappened === "string"
              ? item.whatHappened
              : typeof item.description === "string"
              ? item.description
              : "",
          whyItMatters:
            typeof item.whyItMatters === "string"
              ? item.whyItMatters
              : "",
          howToImprove:
            typeof item.howToImprove === "string"
              ? item.howToImprove
              : typeof item.recommendation === "string"
              ? item.recommendation
              : "",
          expectedDescription:
            typeof item.expectedDescription === "string"
              ? item.expectedDescription
              : "Maintain a natural upright posture with relaxed shoulders and controlled movement.",
          timestamp:
            typeof item.timestamp === "number"
              ? item.timestamp
              : undefined,
          evidenceImage: resolveBackendAssetUrl(
            typeof item.evidenceImage === "string"
              ? item.evidenceImage
              : typeof item.image === "string"
              ? item.image
              : undefined
          ),
          image: resolveBackendAssetUrl(
            typeof item.image === "string"
              ? item.image
              : undefined
          ),
          annotatedFrame: resolveBackendAssetUrl(
            typeof item.annotatedFrame === "string"
              ? item.annotatedFrame
              : undefined
          ),
        }));

      const normalizedIssues: VideoIssue[] = Array.isArray(data.issues)
        ? data.issues
            .filter((item: unknown) => typeof item === "object" && item !== null)
            .map((item: any) => ({
              title:
                typeof item.title === "string"
                  ? item.title
                  : "Observation",
              severity:
                item.severity === "high" ||
                item.severity === "medium" ||
                item.severity === "low"
                  ? item.severity
                  : "medium",
              description:
                typeof item.description === "string"
                  ? item.description
                  : "",
              recommendation:
                typeof item.recommendation === "string"
                  ? item.recommendation
                  : "",
              timestamp:
                typeof item.timestamp === "number"
                  ? item.timestamp
                  : undefined,
              image: resolveBackendAssetUrl(
                typeof item.image === "string"
                  ? item.image
                  : undefined
              ),
              evidenceImage: resolveBackendAssetUrl(
                typeof item.evidenceImage === "string"
                  ? item.evidenceImage
                  : typeof item.image === "string"
                  ? item.image
                  : undefined
              ),
              whatHappened:
                typeof item.whatHappened === "string"
                  ? item.whatHappened
                  : typeof item.description === "string"
                  ? item.description
                  : "",
              whyItMatters:
                typeof item.whyItMatters === "string"
                  ? item.whyItMatters
                  : "",
              howToImprove:
                typeof item.howToImprove === "string"
                  ? item.howToImprove
                  : typeof item.recommendation === "string"
                  ? item.recommendation
                  : "",
              expectedDescription:
                typeof item.expectedDescription === "string"
                  ? item.expectedDescription
                  : "Maintain a natural upright posture with relaxed shoulders and controlled movement.",
            }))
        : [];

      const normalizedStrengths = Array.isArray(data.strengths)
        ? data.strengths
            .map((item: any) =>
              typeof item === "string"
                ? item
                : item && typeof item === "object"
                ? item.description || item.title || ""
                : ""
            )
            .filter(Boolean)
        : [];

      const normalizedImprovements = Array.isArray(data.improvements)
        ? data.improvements
            .map((item: any) =>
              typeof item === "string"
                ? item
                : item && typeof item === "object"
                ? item.description || item.title || ""
                : ""
            )
            .filter(Boolean)
        : [];

      const normalizedEvidenceImages = Array.isArray(data.evidenceImages)
        ? data.evidenceImages
            .filter((item: unknown): item is string => typeof item === "string")
            .map(resolveBackendAssetUrl)
        : normalizedObservations
            .map((item) => item.evidenceImage || item.image || "")
            .filter(Boolean);

      // Sort by severity
      const sortedObservations = [...normalizedObservations].sort((a, b) => {
        const severityRank = (value?: string) =>
          value === "high" ? 3 : value === "medium" ? 2 : 1;

        const aSeverity = severityRank((a as any).severity || (a as any).status);
        const bSeverity = severityRank((b as any).severity || (b as any).status);

        if (bSeverity !== aSeverity) {
          return bSeverity - aSeverity;
        }
        return (a.timestamp ?? 0) - (b.timestamp ?? 0);
      });

      const majorObservations = sortedObservations.slice(0, 3);

      const advancedResult: UploadedVideoResult = {
        overallScore: Number(data.overallScore ?? data.overall ?? 0),
        confidence: Number(data.confidence ?? 0),
        bodyLanguage: Number(data.bodyLanguage ?? 0),
        posture: Number(data.posture ?? 0),
        eyeContact: Number(data.eyeContact ?? 0),
        facialExpression: Number(data.facialExpression ?? 0),
        communication: Number(data.communication ?? data.metrics?.communication ?? 0),
        headMovement: Number(data.headMovement ?? data.metrics?.headMovement ?? 0),
        handGestures: Number(data.handGestures ?? data.metrics?.handGestures ?? 0),
        summary: typeof data.summary === "string" ? data.summary : "Your video has been analyzed.",
        strengths: normalizedStrengths,
        improvements: normalizedImprovements,
        observations: majorObservations,
        issues: normalizedIssues,
        evidenceImages: normalizedEvidenceImages,
        metrics: {
          posture: Number(data.metrics?.posture ?? data.posture ?? 0),
          bodyLanguage: Number(data.metrics?.bodyLanguage ?? data.bodyLanguage ?? 0),
          confidence: Number(data.metrics?.confidence ?? data.confidence ?? 0),
          eyeContact: Number(data.metrics?.eyeContact ?? data.eyeContact ?? 0),
          facialExpression: Number(data.metrics?.facialExpression ?? data.facialExpression ?? 0),
          communication: Number(data.metrics?.communication ?? data.communication ?? 0),
          headMovement: Number(data.metrics?.headMovement ?? data.headMovement ?? 0),
          handGestures: Number(data.metrics?.handGestures ?? data.handGestures ?? 0),
        },
      };

      setUploadProgress(100);
      setUploadedVideoResult(advancedResult);
      setScreen("uploadResult");
    } catch (analysisError) {
      console.error("Uploaded video analysis error:", analysisError);
      setError(
        analysisError instanceof Error ? analysisError.message : "Video analysis failed."
      );
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // LOCAL RESULT GENERATION
  // ============================================================

  function createLocalInterviewResult(): InterviewResult {
    const userAnswers = conversation.filter((item) => item.role === "user");
    const answerCount = userAnswers.length;
    const allText = userAnswers.map((item) => item.text).join(" ").trim();
    const totalWords = allText ? allText.split(/\s+/).length : 0;
    const averageWords = answerCount > 0 ? totalWords / answerCount : 0;

    const sentences = allText.split(/[.!?]+/).filter((item) => item.trim().length > 0);

    const fillerWords = ["umm", "um", "uh", "like", "basically", "actually"];
    const lowerText = allText.toLowerCase();
    const fillerCount = fillerWords.reduce((count, word) => {
      const matches = lowerText.match(new RegExp(`\\b${word}\\b`, "g"));
      return count + (matches ? matches.length : 0);
    }, 0);

    const answerQuality = Math.max(25, Math.min(100, Math.round(
      45 + Math.min(30, averageWords * 2) + Math.min(20, answerCount * 4) - Math.min(15, fillerCount * 2)
    )));

    const communication = Math.max(25, Math.min(100, Math.round(
      45 + Math.min(25, sentences.length * 4) + Math.min(20, averageWords / 3) - Math.min(15, fillerCount * 2)
    )));

    const faceAttention = cameraAnalysisRef.current;
    const confidence = Math.max(25, Math.min(100, Math.round(
      55 + Math.min(20, answerCount * 5) + (faceAttention.faceDetected ? 10 : -10) - Math.min(20, faceAttention.lookingAwayDuration * 1.5)
    )));

    const bodyLanguage = Math.max(25, Math.min(100, Math.round(
      60 + (faceAttention.attentionStatus === "focused" ? 15 : 0) - Math.min(25, faceAttention.lookingAwayDuration * 1.5)
    )));

    const posture = Math.max(25, Math.min(100, Math.round(
      60 + (faceAttention.faceDetected ? 15 : -10)
    )));

    const eyeContact = Math.max(25, Math.min(100, Math.round(
      faceAttention.attentionStatus === "focused" ? 82 : faceAttention.attentionStatus === "looking_away" ? 55 : 40
    )));

    const facialExpression = Math.max(25, Math.min(100, Math.round(
      faceAttention.faceDetected ? 78 : 40
    )));

    const completeness = Math.max(10, Math.min(100, Math.round(
      (answerCount / Math.max(1, Math.min(5, practiceQuestion || 5))) * 100
    )));

    const overall = Math.max(20, Math.min(100, Math.round(
      answerQuality * 0.25 +
      communication * 0.20 +
      confidence * 0.15 +
      bodyLanguage * 0.15 +
      eyeContact * 0.10 +
      facialExpression * 0.05 +
      completeness * 0.10
    )));

    const strengths: string[] = [];
    const improvements: string[] = [];

    if (answerCount >= 2) {
      strengths.push("You answered multiple questions and kept the interview moving.");
    }
    if (averageWords >= 35) {
      strengths.push("Your answers contained enough detail to explain your thinking.");
    }
    if (fillerCount <= 2) {
      strengths.push("Your responses showed relatively controlled communication.");
    }
    if (faceAttention.faceDetected) {
      strengths.push("Your face was detected during the interview, giving the session useful visual context.");
    }

    if (answerCount < 3) {
      improvements.push("Try to give a complete answer to every interview question.");
    }
    if (averageWords < 30) {
      improvements.push("Add a little more structure, context and specific examples to your answers.");
    }
    if (fillerCount > 2) {
      improvements.push("Reduce filler words and pause briefly instead of filling silence.");
    }
    if (faceAttention.attentionStatus === "looking_away") {
      improvements.push("Keep your visual attention on the interviewer and camera more consistently.");
    }
    if (!faceAttention.faceDetected) {
      improvements.push("Keep your face clearly visible to the camera during the interview.");
    }

    if (strengths.length === 0) {
      strengths.push("You completed the interview session and provided usable responses for review.");
    }
    if (improvements.length === 0) {
      improvements.push("Keep practicing with specific examples and concise, structured answers.");
    }

    const summary =
      overall >= 80
        ? "Strong interview foundation. Your answers and interview presence were generally consistent."
        : overall >= 60
        ? "Good foundation. With clearer structure and more specific examples, your interview performance can improve further."
        : "This session shows a starting point. Focus on giving fuller, more structured answers in the next practice round.";

    return {
      overall,
      confidence,
      bodyLanguage,
      posture,
      eyeContact,
      facialExpression,
      communication,
      summary,
      strengths: strengths.slice(0, 4),
      improvements: improvements.slice(0, 4),
      issues: [],
    };
  }

  function openResults() {
    const generatedResult = createLocalInterviewResult();
    setInterviewResult(generatedResult);
    setScreen("resultOverview");
  }

  function getObservationImage(observation: VideoObservation) {
    return observation.evidenceImage || observation.image || "";
  }

  // ============================================================
  // START AGAIN
  // ============================================================

  function startAgain() {
    stopListening();
    stopCamera();
    clearInterviewTimer();

    if (videoPreview) {
      URL.revokeObjectURL(videoPreview);
    }
    if (uploadedVideoPreview) {
      URL.revokeObjectURL(uploadedVideoPreview);
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setScreen("home");
    setSituation("");
    setResult(null);
    setCurrentQuestion(0);
    setAnswer("");
    setAnswers([]);
    setSelectedCharacter(null);
    setConversation([]);
    setPracticeQuestion(0);
    setPracticeAnswer("");
    setSessionStarted(false);
    setInterviewTimeExpired(false);
    setInterviewSeconds(60);
    setInterviewCompleted(false);
    setInterviewResult(null);
    setUploadedVideoResult(null);
    setUploadedVideo(null);
    setUploadedVideoPreview("");
    setUploadProgress(0);
    setRecordedVideo(null);
    setVideoPreview("");
    setShowAnalyze(false);

    interviewCompletedRef.current = false;
    setInterviewerEmotion("friendly");
    setInterviewerTone("warm");
    setNextAction("ask");
    setLoading(false);
    setError("");
  }

  // ============================================================
  // CLEANUP
  // ============================================================

  useEffect(() => {
    return () => {
      clearInterviewTimer();
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (videoPreview) {
        URL.revokeObjectURL(videoPreview);
      }
      if (uploadedVideoPreview) {
        URL.revokeObjectURL(uploadedVideoPreview);
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // ============================================================
  // RENDER
  // ============================================================

  const activeOverallScore = uploadedVideoResult?.overallScore ?? interviewResult?.overall ?? 0;
  const scoreOffset = 565 - (565 * animatedScore) / 100;

  const majorVideoObservations = uploadedVideoResult
    ? [...uploadedVideoResult.observations]
        .sort((a, b) => {
          const severityRank = (value?: string) =>
            value === "high" ? 3 : value === "medium" ? 2 : 1;

          const aSeverity = severityRank((a as any).severity || (a as any).status);
          const bSeverity = severityRank((b as any).severity || (b as any).status);

          if (bSeverity !== aSeverity) {
            return bSeverity - aSeverity;
          }
          return (a.timestamp ?? 0) - (b.timestamp ?? 0);
        })
        .slice(0, 3)
    : [];

  // Load voices for speech
  useEffect(() => {
    const loadVoices = () => {
      window.speechSynthesis.getVoices();
    };
    
    loadVoices();
    
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070B14] text-white">
      <div className="pointer-events-none absolute left-1/2 top-[-250px] h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-blue-600/[0.1] blur-[150px]" />

      <div className="pointer-events-none absolute bottom-[-250px] right-[-150px] h-[550px] w-[550px] rounded-full bg-violet-600/[0.08] blur-[150px]" />

      <nav className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-500 text-base font-bold">
            I
          </div>
          <span className="text-base font-semibold tracking-wide">INTERVET</span>
        </div>
        <div className="hidden text-sm text-slate-500 sm:block">Practice. Improve. Succeed.</div>
      </nav>

      <section className="relative z-10 mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-7xl items-center justify-center px-5 pb-10">
        {/* =====================================================
            HOME - UPDATED WITH TOGGLE
        ===================================================== */}

        {screen === "home" && (
          <div className="w-full max-w-5xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-cyan-400" />
              AI-powered interview preparation
            </div>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl">
              What do you want to
              <span className="block bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                prepare for?
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-400 md:text-base">
              Choose your preparation path. Describe your interview situation or upload an existing interview video for advanced AI body-language analysis.
            </p>

            <div className="mt-10">
              {/* Main Section - Prepare for Interview */}
              <div className="rounded-[28px] border border-white/[0.09] bg-[#0D1322]/80 p-4 text-left backdrop-blur-xl">
                <div className="p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/10 text-xl">✦</div>
                      <div>
                        <h2 className="font-semibold">Prepare for an interview</h2>
                        <p className="text-xs text-slate-500">AI interviewer practice</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowAnalyze(!showAnalyze)}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium hover:bg-white/10 transition-all duration-300 hover:border-[#EC9884]/50"
                    >
                      {showAnalyze ? (
                        <>
                          <span className="text-lg">−</span>
                          Close Analysis
                        </>
                      ) : (
                        <>
                          <span className="text-lg">+</span>
                          Add Analysis
                        </>
                      )}
                    </button>
                  </div>

                  <textarea
                    value={situation}
                    onChange={(e) => setSituation(e.target.value)}
                    disabled={loading}
                    placeholder="For example: Tomorrow I have a software developer interview. I'm a fresher and I want to prepare..."
                    className="mt-4 h-28 w-full resize-none rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-4 text-sm leading-relaxed text-white outline-none placeholder:text-slate-500"
                  />

                  <div className="mt-3 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={isListening ? stopListening : startListening}
                      className={`rounded-xl px-3 py-2 text-sm ${
                        isListening
                          ? "bg-red-500/10 text-red-400"
                          : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      {isListening ? "● Listening..." : "🎤 Speak"}
                    </button>

                    <button
                      type="button"
                      onClick={analyzeSituation}
                      disabled={loading || !situation.trim()}
                      className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 py-2.5 text-sm font-medium disabled:opacity-40"
                    >
                      {loading ? "Understanding..." : "Continue →"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Expandable Section - Analyze Interview Video */}
              {showAnalyze && (
                <div className="mt-4 rounded-[28px] border border-[#EC9884]/30 bg-[#EC9884]/5 p-4 text-left backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
                  <div className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/10 text-xl">+</div>
                      <div>
                        <h2 className="font-semibold text-[#EC9884]">Analyze an interview video</h2>
                        <p className="text-xs text-slate-500">Advanced visual AI analysis</p>
                      </div>
                    </div>

                    <input
                      ref={uploadVideoRef}
                      type="file"
                      accept="video/*"
                      onChange={handleUploadedVideo}
                      className="hidden"
                    />

                    {!uploadedVideo ? (
                      <button
                        type="button"
                        onClick={openVideoPicker}
                        className="mt-4 flex h-28 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.025] transition hover:border-cyan-400/40 hover:bg-cyan-400/[0.03]"
                      >
                        <div className="text-3xl text-cyan-400">+</div>
                        <p className="mt-2 text-sm font-medium">Upload interview video</p>
                        <p className="mt-1 text-xs text-slate-500">MP4, WebM, MOV and other video formats</p>
                      </button>
                    ) : (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-black/20">
                        <video src={uploadedVideoPreview} controls className="max-h-[180px] w-full object-contain" />
                        <div className="flex items-center justify-between p-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm">{uploadedVideo.name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {(uploadedVideo.size / (1024 * 1024)).toFixed(1)} MB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={openVideoPicker}
                            className="rounded-xl bg-white/[0.06] px-3 py-2 text-xs text-slate-300"
                          >
                            Change
                          </button>
                        </div>
                      </div>
                    )}

                    {uploadedVideo && (
                      <button
                        type="button"
                        onClick={analyzeUploadedVideo}
                        disabled={loading}
                        className="mt-3 w-full rounded-xl bg-gradient-to-r from-violet-500 via-blue-600 to-cyan-500 px-5 py-3 text-sm font-medium disabled:opacity-40"
                      >
                        {loading ? `Analyzing video ${uploadProgress}%...` : "Analyze Video →"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {loading && uploadedVideo && (
              <div className="mx-auto mt-5 max-w-2xl">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Extracting frames and analyzing posture, body language, eye contact and interview behavior...
                </p>
              </div>
            )}

            {error && <p className="mt-5 text-sm text-red-400">{error}</p>}
          </div>
        )}

        {/* =====================================================
            QUESTION
        ===================================================== */}

        {screen === "question" && result && (
          <div className="w-full max-w-2xl">
            <button type="button" onClick={startAgain} className="mb-8 text-sm text-slate-400 hover:text-white">
              ← Start over
            </button>

            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-slate-500">Understanding your situation</span>
              <span className="text-sm text-cyan-400">
                {currentQuestion + 1} / {result.questions.length}
              </span>
            </div>

            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-500"
                style={{ width: `${((currentQuestion + 1) / result.questions.length) * 100}%` }}
              />
            </div>

            {currentQuestion === 0 && (
              <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
                <p className="mb-2 text-xs uppercase tracking-[0.2em] text-cyan-400">I understand</p>
                <p className="text-sm leading-relaxed text-slate-300">{result.understanding}</p>
              </div>
            )}

            <div className="mt-10">
              <h1 className="text-2xl font-medium leading-relaxed md:text-3xl">
                {result.questions[currentQuestion]}
              </h1>

              <div className="mt-8 rounded-2xl border border-white/[0.09] bg-[#0D1322]/80 p-3">
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Type your answer..."
                  className="h-28 w-full resize-none bg-transparent px-3 py-3 text-sm text-white outline-none"
                />

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    className="rounded-xl px-3 py-2 text-sm text-cyan-400"
                  >
                    {isListening ? "● Listening..." : "🎤 Speak"}
                  </button>

                  <button
                    type="button"
                    onClick={submitAnswer}
                    disabled={!answer.trim()}
                    className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 py-2.5 text-sm disabled:opacity-40"
                  >
                    {currentQuestion === result.questions.length - 1 ? "Review →" : "Continue →"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================
            REVIEW
        ===================================================== */}

        {screen === "review" && result && (
          <div className="w-full max-w-3xl">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-500 text-xl">
                ✓
              </div>
              <h1 className="mt-5 text-3xl font-semibold">Let&apos;s review your preparation.</h1>
            </div>

            <div className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5">
              <p className="mb-2 text-xs uppercase tracking-[0.18em] text-cyan-400">Your situation</p>
              <p className="text-sm leading-relaxed text-slate-300">{situation}</p>

              <div className="mt-5 space-y-3">
                {answers.map((item, index) => (
                  <div key={index} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                    <p className="text-sm text-slate-300">
                      {String(index + 1).padStart(2, "0")}. {item.question}
                    </p>
                    <p className="mt-3 text-sm font-medium">{item.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedCharacter(null);
                  setScreen("character");
                }}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-8 py-3.5 text-sm font-medium"
              >
                Start Practice →
              </button>
              <button type="button" onClick={startAgain} className="text-sm text-slate-500">
                ← Start over
              </button>
            </div>
          </div>
        )}

        {/* =====================================================
            CHARACTER
        ===================================================== */}

        {screen === "character" && (
          <div className="w-full max-w-5xl">
            <div className="text-center">
              <h1 className="text-3xl font-semibold">Choose your interviewer</h1>
              <p className="mt-3 text-sm text-slate-400">Select who you want to practice with.</p>
            </div>

            <div className="mt-10 grid max-h-[65vh] gap-6 overflow-y-auto pr-1 [scrollbar-width:none] md:grid-cols-2 [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setSelectedCharacter("male")}
                className={`overflow-hidden rounded-3xl border text-left ${
                  selectedCharacter === "male" ? "border-cyan-400" : "border-white/[0.08]"
                }`}
              >
                <img
                  src="/characters/male.png"
                  alt="Male interviewer"
                  className="h-[340px] w-full object-cover object-top"
                />
                <div className="p-6">
                  <h2 className="text-xl font-semibold">Male Interviewer</h2>
                  <p className="mt-3 text-sm text-slate-400">An experienced and confident professional interviewer.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedCharacter("female")}
                className={`overflow-hidden rounded-3xl border text-left ${
                  selectedCharacter === "female" ? "border-violet-400" : "border-white/[0.08]"
                }`}
              >
                <img
                  src="/characters/female.png"
                  alt="Female interviewer"
                  className="h-[340px] w-full object-cover object-top"
                />
                <div className="p-6">
                  <h2 className="text-xl font-semibold">Female Interviewer</h2>
                  <p className="mt-3 text-sm text-slate-400">A professional interviewer for a natural practice experience.</p>
                </div>
              </button>
            </div>

            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={!selectedCharacter || loading}
                onClick={startPractice}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-9 py-3.5 text-sm font-medium disabled:opacity-40"
              >
                {loading ? "Preparing..." : "Start Interview →"}
              </button>
            </div>
          </div>
        )}

        {/* =====================================================
            LIVE PRACTICE
        ===================================================== */}

        {screen === "practice" && selectedCharacter && result && (
          <div className="w-full">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <p className="text-xs tracking-[0.2em] text-cyan-400">INTERVET</p>
                <h1 className="mt-1 text-xl font-semibold">Live Session</h1>
              </div>

              <div className="flex items-center gap-3">
                <div className="rounded-full border border-white/[0.08] px-3 py-2 text-xs">
                  <span
                    className={`mr-2 inline-block h-2 w-2 rounded-full ${
                      recording
                        ? "animate-pulse bg-red-400"
                        : isSpeaking
                        ? "animate-pulse bg-emerald-400"
                        : "bg-cyan-400"
                    }`}
                  />
                  {recording ? "Recording" : isSpeaking ? "Interviewer speaking" : "Live session"}
                </div>

                {!interviewCompleted && (
                  <div className="rounded-full border border-white/[0.08] px-3 py-2 text-xs text-cyan-400">
                    Question {Math.max(1, practiceQuestion)}
                  </div>
                )}

                {!interviewCompleted && (
                  <div
                    className={`rounded-full border px-3 py-2 text-xs font-medium ${
                      interviewSeconds <= 10
                        ? "border-red-400/30 bg-red-400/10 text-red-300"
                        : "border-cyan-400/20 bg-cyan-400/[0.05] text-cyan-300"
                    }`}
                  >
                    {String(Math.floor(interviewSeconds / 60)).padStart(2, "0")}:
                    {String(interviewSeconds % 60).padStart(2, "0")}
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
              <div className="flex flex-col gap-6">
                <div className="relative h-[400px] overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0D1322]">
                  {cameraOn ? (
                    <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center">
                      <div className="text-4xl">📷</div>
                      <p className="mt-4 text-sm text-slate-400">Camera is off</p>
                      <button
                        type="button"
                        onClick={startCamera}
                        className="mt-4 rounded-xl bg-cyan-500/10 px-5 py-2.5 text-sm text-cyan-400"
                      >
                        Enable Camera & Recording
                      </button>
                    </div>
                  )}

                  <div className="absolute left-4 top-4 rounded-full bg-black/50 px-3 py-2 text-[10px] tracking-[0.15em] backdrop-blur">
                    USER CAMERA
                  </div>

                  {cameraOn && (
                    <div className="absolute right-4 top-4 rounded-full border border-white/[0.08] bg-black/50 px-3 py-2 text-[10px] backdrop-blur">
                      <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-red-400" />
                      RECORDING
                    </div>
                  )}

                  {cameraOn && (
                    <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2">
                      <div
                        className={`rounded-full border px-3 py-2 text-[10px] backdrop-blur ${
                          attentionStatus === "focused"
                            ? "border-emerald-400/20 bg-black/60 text-emerald-300"
                            : attentionStatus === "looking_away"
                            ? "border-amber-400/20 bg-black/60 text-amber-300"
                            : attentionStatus === "no_face"
                            ? "border-red-400/20 bg-black/60 text-red-300"
                            : "border-cyan-400/20 bg-black/60 text-cyan-300"
                        }`}
                      >
                        <span
                          className={`mr-2 inline-block h-2 w-2 rounded-full ${
                            attentionStatus === "focused"
                              ? "bg-emerald-400"
                              : attentionStatus === "looking_away"
                              ? "animate-pulse bg-amber-400"
                              : attentionStatus === "no_face"
                              ? "animate-pulse bg-red-400"
                              : "animate-pulse bg-cyan-400"
                          }`}
                        />
                        {attentionStatus === "focused"
                          ? "Face detected · Focused"
                          : attentionStatus === "looking_away"
                          ? `Looking away · ${Math.min(10, lookingAwayDuration)}s`
                          : attentionStatus === "no_face"
                          ? `Face not detected · ${Math.min(7, lookingAwayDuration)}s`
                          : "Detecting face..."}
                      </div>

                      {attentionWarning && (
                        <div className="rounded-full border border-amber-400/20 bg-black/70 px-3 py-2 text-[10px] text-amber-300 backdrop-blur">
                          {attentionWarning}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex h-[390px] flex-col overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025]">
                  <div className="border-b border-white/[0.08] px-5 py-4">
                    <p className="font-medium">Conversation</p>
                    <p className="mt-1 text-xs text-slate-500">Interview interaction</p>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto p-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {conversation.map((item, index) => (
                      <div key={index} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            item.role === "user"
                              ? "bg-blue-600 text-white"
                              : "bg-white/[0.07] text-slate-300"
                          }`}
                        >
                          <p className="mb-1 text-[9px] uppercase tracking-wider opacity-60">
                            {item.role === "user" ? "You" : "INTERVET"}
                          </p>
                          {item.text}
                        </div>
                      </div>
                    ))}
                  </div>

                  {sessionStarted && !interviewCompleted && (
                    <div className="border-t border-white/[0.08] p-4">
                      <textarea
                        value={practiceAnswer}
                        onChange={(e) => setPracticeAnswer(e.target.value)}
                        placeholder="Your answer..."
                        className="h-24 w-full resize-none rounded-xl bg-white/[0.05] p-3 text-sm outline-none placeholder:text-slate-500"
                      />

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={isListening ? stopListening : startListening}
                          className={`rounded-xl px-4 py-2.5 text-sm ${
                            isListening
                              ? "bg-red-500/10 text-red-400"
                              : "bg-cyan-500/10 text-cyan-400"
                          }`}
                        >
                          {isListening ? "● Listening..." : "🎤 Speak"}
                        </button>

                        <button
                          type="button"
                          disabled={!practiceAnswer.trim() || loading}
                          onClick={submitPracticeAnswer}
                          className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-5 py-2.5 text-sm disabled:opacity-40"
                        >
                          {loading ? "Thinking..." : "Send Answer →"}
                        </button>
                      </div>
                    </div>
                  )}

                  {interviewCompleted && (
                    <div className="border-t border-white/[0.08] p-4 text-center">
                      <p className="text-sm text-emerald-400">Interview completed.</p>
                      <p className="mt-2 text-xs text-cyan-300">
                        Your interview is complete. Review your interview report.
                      </p>

                      <button
                        type="button"
                        disabled={loading || !recordedVideo}
                        onClick={openResults}
                        className="mt-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-6 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {loading
                          ? "Preparing Report..."
                          : recordedVideo
                          ? "View Interview Report →"
                          : "Preparing Interview Report..."}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="relative min-h-[796px] overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0D1322]">
                <img
                  src={selectedCharacter === "male" ? "/characters/male.png" : "/characters/female.png"}
                  alt="Interviewer"
                  className="absolute inset-0 h-full w-full object-cover object-top"
                />

                <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[#070B14] via-[#070B14]/30 to-transparent" />

                <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-xs capitalize backdrop-blur">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isSpeaking
                        ? "animate-pulse bg-emerald-400"
                        : interviewerEmotion === "serious"
                        ? "bg-amber-400"
                        : interviewerEmotion === "challenging"
                        ? "bg-red-400"
                        : "bg-cyan-400"
                    }`}
                  />
                  {isSpeaking ? "Speaking" : interviewerEmotion}
                </div>

                <div className="absolute bottom-8 left-8">
                  <p className="text-xs tracking-[0.2em] text-cyan-400">INTERVET AI</p>
                  <h2 className="mt-2 text-2xl font-semibold">
                    {selectedCharacter === "male" ? "Male Interviewer" : "Female Interviewer"}
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300">
                    {interviewCompleted
                      ? "Your interview is complete. Your report is ready to review."
                      : "I'm listening. Take your time and answer naturally."}
                  </p>
                </div>
              </div>
            </div>

            {error && <p className="mt-5 text-center text-sm text-red-400">{error}</p>}
          </div>
        )}

        {/* =====================================================
            ADVANCED UPLOADED VIDEO RESULT — PAGE 1
        ===================================================== */}

        {screen === "uploadResult" && uploadedVideoResult && (
          <div className="w-full max-w-6xl animate-[fadeIn_.5s_ease-out]">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-violet-400">ADVANCED VIDEO ANALYSIS</p>
                <h1 className="mt-2 text-3xl font-semibold md:text-4xl">Here&apos;s how your interview went.</h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
                  INTERVET analyzed your uploaded video frame by frame and generated feedback from the visual signals found in it.
                </p>
              </div>

              <button
                type="button"
                onClick={startAgain}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-5 py-3 text-sm text-slate-300 transition hover:bg-white/[0.07]"
              >
                ← Back Home
              </button>
            </div>

            <div className="rounded-[30px] border border-white/[0.08] bg-white/[0.025] p-5 md:p-7">
              <div className="grid items-center gap-7 lg:grid-cols-[280px_1fr]">
                <div className="flex flex-col items-center justify-center">
                  <p className="text-xs tracking-[0.2em] text-slate-500">OVERALL PERFORMANCE</p>

                  <div className="relative mt-4 flex h-[235px] w-[235px] items-center justify-center">
                    <svg viewBox="0 0 200 200" className="-rotate-90">
                      <circle cx="100" cy="100" r="86" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
                      <circle
                        cx="100"
                        cy="100"
                        r="86"
                        fill="none"
                        stroke="url(#uploadScoreGradientPage1)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray="540"
                        strokeDashoffset={540 - (540 * (Number(uploadedVideoResult.overallScore) || 0)) / 100}
                        className="transition-all duration-100 ease-linear"
                      />
                      <defs>
                        <linearGradient id="uploadScoreGradientPage1" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#22d3ee" />
                          <stop offset="55%" stopColor="#2563eb" />
                          <stop offset="100%" stopColor="#8b5cf6" />
                        </linearGradient>
                      </defs>
                    </svg>

                    <div className="absolute text-center">
                      <div className="text-6xl font-semibold">
                        {Math.max(0, Math.min(100, Number(uploadedVideoResult.overallScore) || 0))}
                      </div>
                      <div className="mt-1 text-sm text-slate-500">/ 100</div>
                      <div className="mt-1 text-xs tracking-[0.18em] text-slate-500">PERFORMANCE</div>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl border border-cyan-400/10 bg-cyan-400/[0.035] p-6">
                  <p className="text-xs tracking-[0.2em] text-cyan-400">AI SUMMARY</p>
                  <h2 className="mt-3 text-2xl font-semibold">
                    {(Number(uploadedVideoResult.overallScore) || 0) >= 80
                      ? "Strong interview presence"
                      : (Number(uploadedVideoResult.overallScore) || 0) >= 60
                      ? "Good foundation with room to improve"
                      : "Several areas need attention"}
                  </h2>
                  <p className="mt-4 text-sm leading-7 text-slate-300">{uploadedVideoResult.summary}</p>
                  <div className="mt-6 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-2">
                      {uploadedVideo?.name || "Uploaded interview"}
                    </span>
                    <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-2">
                      {uploadedVideoResult.observations.length} moments detected
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-7 grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[0.035] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-400/10 text-lg text-emerald-400">
                    ✓
                  </div>
                  <div>
                    <h2 className="font-semibold">What you did well</h2>
                    <p className="text-xs text-slate-500">Positive signals detected in your video</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {uploadedVideoResult.strengths.length > 0 ? (
                    uploadedVideoResult.strengths.map((item, index) => (
                      <div key={index} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                        <p>{item}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-500">
                      No major positive signal was returned by the analysis.
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-3xl border border-amber-400/15 bg-amber-400/[0.035] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-400/10 text-lg text-amber-400">
                    ↑
                  </div>
                  <div>
                    <h2 className="font-semibold">What to improve</h2>
                    <p className="text-xs text-slate-500">Changes that can strengthen your interview presence</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {uploadedVideoResult.improvements.length > 0 ? (
                    uploadedVideoResult.improvements.map((item, index) => (
                      <div key={index} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                        <p>{item}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-500">
                      No specific improvement item was returned by the analysis.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-7 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-cyan-500/[0.05] via-blue-500/[0.035] to-violet-500/[0.05] p-6 text-center">
              <p className="text-xs tracking-[0.2em] text-cyan-400">OVERALL TAKEAWAY</p>
              <p className="mx-auto mt-3 max-w-3xl text-sm leading-relaxed text-slate-300">{uploadedVideoResult.summary}</p>
            </div>

            <div className="mt-7 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setScreen("uploadResultDetails")}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-8 py-3.5 text-sm font-medium shadow-lg shadow-blue-500/10"
              >
                View Detailed Analysis →
              </button>
            </div>
          </div>
        )}

        {/* =====================================================
            ADVANCED UPLOADED VIDEO RESULT — PAGE 2
        ===================================================== */}

        {screen === "uploadResultDetails" && uploadedVideoResult && (
          <div className="w-full max-w-6xl animate-[fadeIn_.5s_ease-out]">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs tracking-[0.22em] text-cyan-400">FRAME-BY-FRAME FEEDBACK</p>
                <h1 className="mt-2 text-3xl font-semibold md:text-4xl">Moments that need attention</h1>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
                  We surface only the most important moments from your video, with visual evidence and practical guidance.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setScreen("uploadResult")}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-5 py-3 text-sm text-slate-300"
              >
                ← Previous
              </button>
            </div>

            <div className="space-y-5">
              {majorVideoObservations.length > 0 ? (
                majorVideoObservations.map((observation, index) => {
                  const evidence = getObservationImage(observation);
                  const comparison = observation.annotatedFrame || "";
                  const severity = (observation as any).severity || (observation as any).status || "medium";

                  return (
                    <div key={index} className="overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.025]">
                      <div className="grid gap-0 lg:grid-cols-[.95fr_1.05fr]">
                        <div className="relative bg-[#090D17]">
                          {evidence ? (
                            <img
                              src={evidence}
                              alt={`Frame showing ${observation.title}`}
                              className="h-full min-h-[300px] w-full object-cover"
                            />
                          ) : (
                            <div className="flex min-h-[300px] items-center justify-center p-8 text-center text-slate-500">
                              No evidence frame returned for this moment.
                            </div>
                          )}

                          {typeof observation.timestamp === "number" && (
                            <div className="absolute bottom-4 left-4 rounded-full border border-white/[0.1] bg-black/75 px-3 py-2 text-xs backdrop-blur">
                              {formatTimestamp(observation.timestamp)}
                            </div>
                          )}
                        </div>

                        <div className="p-6 md:p-7">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="text-xs uppercase tracking-[0.18em] text-cyan-400">
                                Moment {String(index + 1).padStart(2, "0")}
                              </p>
                              <h2 className="mt-2 text-xl font-semibold">{observation.title}</h2>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1.5 text-[10px] uppercase tracking-[0.12em] ${
                                severity === "high"
                                  ? "bg-red-500/10 text-red-400"
                                  : severity === "low" || severity === "good"
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : "bg-amber-500/10 text-amber-400"
                              }`}
                            >
                              {severity}
                            </span>
                          </div>

                          {observation.description && (
                            <p className="mt-4 text-sm leading-relaxed text-slate-300">
                              {observation.description}
                            </p>
                          )}

                          {observation.whatHappened && (
                            <div className="mt-5 rounded-2xl border border-red-400/10 bg-red-400/[0.035] p-4">
                              <p className="text-xs uppercase tracking-[0.15em] text-red-300">What happened</p>
                              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                                {observation.whatHappened}
                              </p>
                            </div>
                          )}

                          {observation.whyItMatters && (
                            <div className="mt-3 rounded-2xl border border-amber-400/10 bg-amber-400/[0.035] p-4">
                              <p className="text-xs uppercase tracking-[0.15em] text-amber-300">Why it matters</p>
                              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                                {observation.whyItMatters}
                              </p>
                            </div>
                          )}

                          {observation.howToImprove && (
                            <div className="mt-3 rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.035] p-4">
                              <p className="text-xs uppercase tracking-[0.15em] text-emerald-300">How to improve</p>
                              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                                {observation.howToImprove}
                              </p>
                            </div>
                          )}

                          {observation.expectedDescription && (
                            <div className="mt-3 rounded-2xl border border-cyan-400/10 bg-cyan-400/[0.035] p-4">
                              <p className="text-xs uppercase tracking-[0.15em] text-cyan-300">
                                Expected posture / body language
                              </p>
                              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                                {observation.expectedDescription}
                              </p>
                            </div>
                          )}

                          {comparison && (
                            <div className="mt-4 overflow-hidden rounded-2xl border border-cyan-400/10 bg-black/20">
                              <div className="border-b border-white/[0.08] px-4 py-3">
                                <p className="text-xs uppercase tracking-[0.15em] text-cyan-300">
                                  AI visual comparison
                                </p>
                              </div>
                              <img
                                src={comparison}
                                alt={`Annotated comparison for ${observation.title}`}
                                className="max-h-[360px] w-full object-contain"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-3xl border border-white/[0.08] bg-white/[0.025] p-10 text-center">
                  <h3 className="font-semibold">No specific frame observations returned</h3>
                  <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500">
                    The backend completed the analysis but did not return any major evidence moments for this video.
                  </p>
                </div>
              )}
            </div>

            {/* PERFORMANCE SIGNALS */}
            <div className="mt-10">
              <p className="text-xs tracking-[0.22em] text-cyan-400">PERFORMANCE SIGNALS</p>
              <h2 className="mt-2 text-2xl font-semibold">What the video tells us</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-500">
                These scores come from the values returned by the video-analysis backend, not from fixed frontend percentages.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: "Confidence", value: uploadedVideoResult.metrics?.confidence ?? uploadedVideoResult.confidence },
                  { label: "Body Language", value: uploadedVideoResult.metrics?.bodyLanguage ?? uploadedVideoResult.bodyLanguage },
                  { label: "Posture", value: uploadedVideoResult.metrics?.posture ?? uploadedVideoResult.posture },
                  { label: "Eye Contact", value: uploadedVideoResult.metrics?.eyeContact ?? uploadedVideoResult.eyeContact },
                  { label: "Facial Expression", value: uploadedVideoResult.metrics?.facialExpression ?? uploadedVideoResult.facialExpression },
                  { label: "Communication", value: uploadedVideoResult.metrics?.communication ?? uploadedVideoResult.communication },
                  { label: "Head Movement", value: uploadedVideoResult.metrics?.headMovement ?? uploadedVideoResult.headMovement },
                  { label: "Hand Gestures", value: uploadedVideoResult.metrics?.handGestures ?? uploadedVideoResult.handGestures },
                ].map((item) => {
                  const value = Math.max(0, Math.min(100, Number(item.value) || 0));

                  return (
                    <div key={item.label} className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm text-slate-300">{item.label}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            Signal from analysis pipeline
                          </p>
                        </div>
                        <span className="text-2xl font-semibold">
                          {value}
                          <span className="ml-1 text-sm text-slate-500">/100</span>
                        </span>
                      </div>

                      <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-700"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* KEY PATTERNS / ISSUES */}
            <div className="mt-8 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6">
              <p className="text-xs tracking-[0.22em] text-cyan-400">KEY PATTERNS</p>
              <h2 className="mt-2 text-2xl font-semibold">Repeated signals found in the video</h2>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {uploadedVideoResult.issues.length > 0 ? (
                  uploadedVideoResult.issues.map((issue, index) => (
                    <div key={index} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-medium">{issue.title}</h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] uppercase ${
                            issue.severity === "high"
                              ? "bg-red-500/10 text-red-400"
                              : issue.severity === "medium"
                              ? "bg-amber-500/10 text-amber-400"
                              : "bg-cyan-500/10 text-cyan-400"
                          }`}
                        >
                          {issue.severity}
                        </span>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-400">{issue.description}</p>

                      {issue.recommendation && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-300">
                          <span className="font-medium text-cyan-400">Recommendation: </span>
                          {issue.recommendation}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.035] p-5 md:col-span-2">
                    <p className="text-sm leading-relaxed text-emerald-300">
                      No repeated negative pattern was returned by the backend.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Evidence Images Gallery */}
            {uploadedVideoResult.evidenceImages.length > 0 && (
              <div className="mt-8 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6">
                <p className="text-xs tracking-[0.2em] text-violet-400">DETECTED VIDEO FRAMES</p>
                <h2 className="mt-2 text-xl font-semibold">Analysis evidence</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {uploadedVideoResult.evidenceImages.map((image, index) => (
                    <div key={index} className="overflow-hidden rounded-2xl border border-white/[0.08] bg-black/20">
                      <img src={image} alt={`Analysis evidence ${index + 1}`} className="aspect-video w-full object-cover" />
                      <div className="border-t border-white/[0.08] px-4 py-3 text-xs text-slate-500">
                        Evidence frame {index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setScreen("uploadResult")}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-7 py-3.5 text-sm text-slate-300"
              >
                ← Previous
              </button>

              <button
                type="button"
                onClick={startAgain}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-8 py-3.5 text-sm font-medium"
              >
                Analyze Another Video →
              </button>
            </div>
          </div>
        )}

        {/* =====================================================
            NORMAL RECORDED RESULT
        ===================================================== */}

        {screen === "resultOverview" && interviewResult && (
          <div className="w-full max-w-6xl animate-[fadeIn_.5s_ease-out]">
            <div className="mb-6 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.06] px-4 py-2 text-xs text-cyan-300">
                INTERVIEW COMPLETE
              </div>

              <h1 className="mt-5 text-3xl font-semibold md:text-4xl">Here&apos;s how your interview went.</h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
                Your interview responses and live attention signals have been reviewed by INTERVET.
              </p>
            </div>

            <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
              <div
                className={`flex flex-col items-center justify-center transition-all duration-700 ${
                  resultAnimated ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
                }`}
              >
                <div className="relative flex h-[280px] w-[280px] items-center justify-center">
                  <svg viewBox="0 0 200 200" className="-rotate-90">
                    <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
                    <circle
                      cx="100"
                      cy="100"
                      r="90"
                      fill="none"
                      stroke="url(#scoreGradient)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray="565"
                      strokeDashoffset={scoreOffset}
                      className="transition-all duration-100 ease-linear"
                    />
                    <defs>
                      <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#22d3ee" />
                        <stop offset="55%" stopColor="#2563eb" />
                        <stop offset="100%" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                  </svg>

                  <div className="absolute text-center">
                    <div className="text-6xl font-semibold">{animatedScore}</div>
                    <div className="mt-1 text-sm text-slate-400">Overall Score</div>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: "Confidence", value: interviewResult.confidence, index: 1 },
                  { label: "Body Language", value: interviewResult.bodyLanguage, index: 2 },
                  { label: "Posture", value: interviewResult.posture, index: 3 },
                  { label: "Eye Contact", value: interviewResult.eyeContact, index: 4 },
                  { label: "Facial Expression", value: interviewResult.facialExpression, index: 4 },
                  { label: "Communication", value: interviewResult.communication, index: 4 },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 transition-all duration-700 ${
                      visibleResultItems >= item.index ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
                    }`}
                  >
                    <p className="text-sm text-slate-400">{item.label}</p>
                    <div className="mt-4">
                      <span className="text-3xl font-semibold">
                        {item.value}
                        <span className="text-base text-slate-500">%</span>
                      </span>
                    </div>
                    <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-1000"
                        style={{ width: visibleResultItems >= item.index ? `${item.value}%` : "0%" }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-5 text-center">
              <p className="text-sm leading-relaxed text-slate-300">{interviewResult.summary}</p>
            </div>

            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={() => setScreen("resultDetails")}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-9 py-3.5 text-sm font-medium"
              >
                Next →
              </button>
            </div>
          </div>
        )}

        {/* =====================================================
            NORMAL RESULT DETAILS
        ===================================================== */}

        {screen === "resultDetails" && interviewResult && (
          <div className="w-full max-w-5xl">
            <div className="text-center">
              <p className="text-xs tracking-[0.25em] text-cyan-400">PERSONALIZED VIDEO FEEDBACK</p>
              <h1 className="mt-3 text-3xl font-semibold md:text-4xl">What you did well and what to improve.</h1>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-emerald-400/15 bg-emerald-400/[0.04] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/10 text-lg text-emerald-400">
                    ✓
                  </div>
                  <div>
                    <p className="font-semibold">What you did well</p>
                    <p className="text-xs text-slate-500">Based on your video</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {interviewResult.strengths.map((item, index) => (
                    <div key={index} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                      <p>{item}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-amber-400/15 bg-amber-400/[0.04] p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/10 text-lg text-amber-400">
                    ↑
                  </div>
                  <div>
                    <p className="font-semibold">Improvement required</p>
                    <p className="text-xs text-slate-500">Focus on these areas next</p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {interviewResult.improvements.map((item, index) => (
                    <div key={index} className="flex gap-3 text-sm leading-relaxed text-slate-300">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                      <p>{item}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {interviewResult.issues.length > 0 && (
              <div className="mt-6 rounded-3xl border border-white/[0.08] bg-white/[0.025] p-6">
                <p className="text-xs tracking-[0.2em] text-cyan-400">KEY OBSERVATIONS</p>
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {interviewResult.issues.map((issue, index) => (
                    <div key={index} className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-medium">{issue.title}</h3>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] uppercase ${
                            issue.severity === "high"
                              ? "bg-red-500/10 text-red-400"
                              : issue.severity === "medium"
                              ? "bg-amber-500/10 text-amber-400"
                              : "bg-cyan-500/10 text-cyan-400"
                          }`}
                        >
                          {issue.severity}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-400">{issue.description}</p>
                      <p className="mt-3 text-sm leading-relaxed text-slate-300">
                        <span className="font-medium text-cyan-400">Recommendation: </span>
                        {issue.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-cyan-500/[0.06] via-blue-500/[0.04] to-violet-500/[0.06] p-6 text-center">
              <p className="text-xs tracking-[0.2em] text-cyan-400">FINAL TAKEAWAY</p>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">{interviewResult.summary}</p>
            </div>

            <div className="mt-8 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setScreen("resultOverview")}
                className="rounded-xl border border-white/[0.08] bg-white/[0.04] px-6 py-3 text-sm text-slate-300"
              >
                ← Back
              </button>

              <button
                type="button"
                onClick={startAgain}
                className="rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 px-7 py-3 text-sm font-medium"
              >
                Start Again →
              </button>
            </div>
          </div>
        )}
      </section>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </main>
  );
}