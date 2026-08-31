import os
import uuid
import math
from pathlib import Path

import cv2
import mediapipe as mp
import numpy as np

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv


# =========================================================
# CONFIG
# =========================================================

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "uploads"
EVIDENCE_DIR = BASE_DIR / "evidence"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)


# =========================================================
# FASTAPI
# =========================================================

app = FastAPI(
    title="INTERVET AI Video Analysis Backend",
    description="Real-time style interview video posture and body-language analysis",
    version="3.0.0"
)


# =========================================================
# STATIC EVIDENCE FILES
# =========================================================

app.mount(
    "/evidence",
    StaticFiles(directory=str(EVIDENCE_DIR)),
    name="evidence"
)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# ALLOWED VIDEO TYPES
# =========================================================

ALLOWED_VIDEO_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo",
    "video/mov",
}


# =========================================================
# ROOT
# =========================================================

@app.get("/")
async def root():
    return {
        "success": True,
        "message": "INTERVET AI Video Analysis Backend is running",
        "version": "3.0.0"
    }


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
async def health():
    return {
        "success": True,
        "status": "healthy",
        "service": "INTERVET AI Video Analysis Backend"
    }


# =========================================================
# BASIC HELPERS
# =========================================================

def distance(point1, point2):
    return math.sqrt(
        (point1[0] - point2[0]) ** 2
        + (point1[1] - point2[1]) ** 2
    )


def midpoint(point1, point2):
    return (
        (point1[0] + point2[0]) / 2,
        (point1[1] + point2[1]) / 2
    )


def clamp(value, minimum=0, maximum=100):
    return max(
        minimum,
        min(
            maximum,
            value
        )
    )


def safe_mean(values, default=0.0):
    if not values:
        return default

    return float(np.mean(values))


def safe_median(values, default=0.0):
    if not values:
        return default

    return float(np.median(values))


def landmark_to_pixel(landmark, width, height):
    x = int(
        np.clip(
            landmark.x * width,
            0,
            width - 1
        )
    )

    y = int(
        np.clip(
            landmark.y * height,
            0,
            height - 1
        )
    )

    return (x, y)


def calculate_angle(a, b, c):
    a = np.array(a, dtype=np.float32)
    b = np.array(b, dtype=np.float32)
    c = np.array(c, dtype=np.float32)

    ba = a - b
    bc = c - b

    denominator = (
        np.linalg.norm(ba)
        * np.linalg.norm(bc)
        + 1e-8
    )

    cosine_angle = (
        np.dot(ba, bc)
        / denominator
    )

    cosine_angle = np.clip(
        cosine_angle,
        -1.0,
        1.0
    )

    angle = np.degrees(
        np.arccos(
            cosine_angle
        )
    )

    return float(angle)


# =========================================================
# EXPECTED POSTURE VISUAL
# =========================================================

def create_expected_posture_image(
    frame,
    landmarks,
    issue_type,
    issue_title
):
    """
    Creates a visual reference showing how the posture
    should approximately look.

    This is NOT an AI-generated human image.
    It is a reference overlay based on detected body geometry.
    """

    reference = frame.copy()

    height, width = reference.shape[:2]

    # -----------------------------------------------------
    # Dark overlay
    # -----------------------------------------------------

    cv2.rectangle(
        reference,
        (0, 0),
        (width, 105),
        (18, 18, 18),
        -1
    )

    cv2.putText(
        reference,
        "EXPECTED POSTURE",
        (25, 38),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.85,
        (60, 220, 120),
        2,
        cv2.LINE_AA
    )

    cv2.putText(
        reference,
        issue_title,
        (25, 75),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.58,
        (255, 255, 255),
        2,
        cv2.LINE_AA
    )

    # -----------------------------------------------------
    # Landmark indices
    # -----------------------------------------------------

    LEFT_SHOULDER = 11
    RIGHT_SHOULDER = 12

    LEFT_ELBOW = 13
    RIGHT_ELBOW = 14

    LEFT_WRIST = 15
    RIGHT_WRIST = 16

    LEFT_HIP = 23
    RIGHT_HIP = 24

    LEFT_KNEE = 25
    RIGHT_KNEE = 26

    NOSE = 0

    # -----------------------------------------------------
    # Extract current coordinates
    # -----------------------------------------------------

    ls = landmarks[LEFT_SHOULDER]
    rs = landmarks[RIGHT_SHOULDER]

    lh = landmarks[LEFT_HIP]
    rh = landmarks[RIGHT_HIP]

    nose = landmarks[NOSE]

    shoulder_center = midpoint(
        ls,
        rs
    )

    hip_center = midpoint(
        lh,
        rh
    )

    # -----------------------------------------------------
    # Build corrected reference
    # -----------------------------------------------------

    reference_shoulder_y = int(
        shoulder_center[1]
    )

    reference_hip_y = int(
        hip_center[1]
    )

    shoulder_center_x = int(
        shoulder_center[0]
    )

    hip_center_x = int(
        hip_center[0]
    )

    # Keep torso approximately vertical
    corrected_shoulder_center = (
        hip_center_x,
        reference_shoulder_y
    )

    # Keep head above torso
    corrected_nose = (
        hip_center_x,
        max(
            80,
            reference_shoulder_y - 95
        )
    )

    shoulder_half_width = max(
        35,
        int(
            distance(
                ls,
                rs
            ) / 2
        )
    )

    # -----------------------------------------------------
    # Corrected shoulders
    # -----------------------------------------------------

    corrected_left_shoulder = (
        corrected_shoulder_center[0]
        - shoulder_half_width,
        reference_shoulder_y
    )

    corrected_right_shoulder = (
        corrected_shoulder_center[0]
        + shoulder_half_width,
        reference_shoulder_y
    )

    # -----------------------------------------------------
    # Corrected hips
    # -----------------------------------------------------

    hip_half_width = max(
        25,
        int(
            distance(
                lh,
                rh
            ) / 2
        )
    )

    corrected_left_hip = (
        hip_center_x - hip_half_width,
        reference_hip_y
    )

    corrected_right_hip = (
        hip_center_x + hip_half_width,
        reference_hip_y
    )

    # -----------------------------------------------------
    # Corrected elbows / wrists
    # -----------------------------------------------------

    corrected_left_elbow = (
        corrected_left_shoulder[0] - 25,
        corrected_left_shoulder[1] + 65
    )

    corrected_right_elbow = (
        corrected_right_shoulder[0] + 25,
        corrected_right_shoulder[1] + 65
    )

    corrected_left_wrist = (
        corrected_left_shoulder[0] - 35,
        corrected_left_shoulder[1] + 115
    )

    corrected_right_wrist = (
        corrected_right_shoulder[0] + 35,
        corrected_right_shoulder[1] + 115
    )

    # -----------------------------------------------------
    # Draw reference skeleton
    # -----------------------------------------------------

    reference_points = {
        "nose": corrected_nose,
        "left_shoulder": corrected_left_shoulder,
        "right_shoulder": corrected_right_shoulder,
        "left_elbow": corrected_left_elbow,
        "right_elbow": corrected_right_elbow,
        "left_wrist": corrected_left_wrist,
        "right_wrist": corrected_right_wrist,
        "left_hip": corrected_left_hip,
        "right_hip": corrected_right_hip,
    }

    connections = [
        (
            "nose",
            "left_shoulder"
        ),
        (
            "nose",
            "right_shoulder"
        ),
        (
            "left_shoulder",
            "right_shoulder"
        ),
        (
            "left_shoulder",
            "left_elbow"
        ),
        (
            "left_elbow",
            "left_wrist"
        ),
        (
            "right_shoulder",
            "right_elbow"
        ),
        (
            "right_elbow",
            "right_wrist"
        ),
        (
            "left_shoulder",
            "left_hip"
        ),
        (
            "right_shoulder",
            "right_hip"
        ),
        (
            "left_hip",
            "right_hip"
        ),
    ]

    for start, end in connections:

        cv2.line(
            reference,
            reference_points[start],
            reference_points[end],
            (60, 220, 120),
            4,
            cv2.LINE_AA
        )

    for point in reference_points.values():

        cv2.circle(
            reference,
            point,
            7,
            (60, 220, 120),
            -1,
            cv2.LINE_AA
        )

    # -----------------------------------------------------
    # Expected posture text
    # -----------------------------------------------------

    expected_text = (
        "Sit upright"
        if issue_type in [
            "torso_lean",
            "shoulder_imbalance"
        ]
        else
        "Use controlled movement"
    )

    cv2.putText(
        reference,
        expected_text,
        (
            25,
            height - 30
        ),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (60, 220, 120),
        2,
        cv2.LINE_AA
    )

    return reference


# =========================================================
# SAVE ACTUAL EVIDENCE
# =========================================================

def save_evidence_pair(
    frame,
    landmarks,
    timestamp,
    issue_type,
    title
):
    evidence_id = uuid.uuid4().hex

    actual_filename = (
        f"{issue_type}_{evidence_id}_actual.jpg"
    )

    expected_filename = (
        f"{issue_type}_{evidence_id}_expected.jpg"
    )

    actual_path = (
        EVIDENCE_DIR
        / actual_filename
    )

    expected_path = (
        EVIDENCE_DIR
        / expected_filename
    )

    # -----------------------------------------------------
    # Actual frame
    # -----------------------------------------------------

    actual = frame.copy()

    height, width = actual.shape[:2]

    cv2.rectangle(
        actual,
        (0, 0),
        (width, 120),
        (12, 12, 12),
        -1
    )

    cv2.putText(
        actual,
        "ISSUE DETECTED",
        (25, 38),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.85,
        (40, 80, 255),
        2,
        cv2.LINE_AA
    )

    cv2.putText(
        actual,
        title,
        (25, 73),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.62,
        (255, 255, 255),
        2,
        cv2.LINE_AA
    )

    cv2.putText(
        actual,
        f"Time: {timestamp:.1f}s",
        (25, 103),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        (210, 210, 210),
        2,
        cv2.LINE_AA
    )

    # -----------------------------------------------------
    # Draw detected skeleton on actual frame
    # -----------------------------------------------------

    skeleton_connections = [
        (
            11,
            12
        ),
        (
            11,
            13
        ),
        (
            13,
            15
        ),
        (
            12,
            14
        ),
        (
            14,
            16
        ),
        (
            11,
            23
        ),
        (
            12,
            24
        ),
        (
            23,
            24
        ),
        (
            23,
            25
        ),
        (
            24,
            26
        ),
    ]

    for start_index, end_index in skeleton_connections:

        start = landmarks[start_index]
        end = landmarks[end_index]

        cv2.line(
            actual,
            start,
            end,
            (255, 180, 30),
            3,
            cv2.LINE_AA
        )

    for point in landmarks:

        cv2.circle(
            actual,
            point,
            4,
            (255, 180, 30),
            -1,
            cv2.LINE_AA
        )

    cv2.imwrite(
        str(actual_path),
        actual
    )

    # -----------------------------------------------------
    # Expected posture image
    # -----------------------------------------------------

    expected = create_expected_posture_image(
        frame,
        landmarks,
        issue_type,
        title
    )

    cv2.imwrite(
        str(expected_path),
        expected
    )

    return {
        "actualImage": (
            f"/evidence/{actual_filename}"
        ),
        "expectedImage": (
            f"/evidence/{expected_filename}"
        )
    }


# =========================================================
# VIDEO ANALYSIS
# =========================================================

def analyze_video_file(video_path):

    cap = cv2.VideoCapture(
        str(video_path)
    )

    if not cap.isOpened():

        raise ValueError(
            "Unable to open uploaded video."
        )

    fps = cap.get(
        cv2.CAP_PROP_FPS
    )

    if not fps or fps <= 0:
        fps = 30.0

    total_frames = int(
        cap.get(
            cv2.CAP_PROP_FRAME_COUNT
        )
    )

    duration = (
        total_frames / fps
        if total_frames > 0
        else 0
    )

    width = int(
        cap.get(
            cv2.CAP_PROP_FRAME_WIDTH
        )
    )

    height = int(
        cap.get(
            cv2.CAP_PROP_FRAME_HEIGHT
        )
    )

    # -----------------------------------------------------
    # Analyze approximately 3 frames/sec
    # -----------------------------------------------------

    frame_interval = max(
        1,
        int(
            fps / 3
        )
    )

    # =====================================================
    # MEDIAPIPE
    # =====================================================

    mp_pose = mp.solutions.pose

    pose = mp_pose.Pose(
        static_image_mode=False,
        model_complexity=1,
        smooth_landmarks=True,
        enable_segmentation=False,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5
    )

    # =====================================================
    # DATA
    # =====================================================

    analyzed_frames = 0
    pose_detected_frames = 0

    shoulder_tilts = []
    torso_angles = []

    body_movements = []
    head_movements = []

    hand_movements = []

    body_centers = []
    head_centers = []

    issue_candidates = []

    previous_body_center = None
    previous_head_center = None
    previous_left_wrist = None
    previous_right_wrist = None

    frame_index = 0

    # =====================================================
    # FRAME LOOP
    # =====================================================

    while True:

        success, frame = cap.read()

        if not success:
            break

        if (
            frame_index
            % frame_interval
            != 0
        ):
            frame_index += 1
            continue

        timestamp = (
            frame_index / fps
        )

        analyzed_frames += 1

        rgb_frame = cv2.cvtColor(
            frame,
            cv2.COLOR_BGR2RGB
        )

        result = pose.process(
            rgb_frame
        )

        if not result.pose_landmarks:

            frame_index += 1
            continue

        pose_detected_frames += 1

        landmarks = (
            result
            .pose_landmarks
            .landmark
        )

        # =================================================
        # REQUIRED POINTS
        # =================================================

        left_shoulder = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.LEFT_SHOULDER
            ],
            width,
            height
        )

        right_shoulder = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.RIGHT_SHOULDER
            ],
            width,
            height
        )

        left_hip = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.LEFT_HIP
            ],
            width,
            height
        )

        right_hip = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.RIGHT_HIP
            ],
            width,
            height
        )

        nose = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.NOSE
            ],
            width,
            height
        )

        left_wrist = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.LEFT_WRIST
            ],
            width,
            height
        )

        right_wrist = landmark_to_pixel(
            landmarks[
                mp_pose.PoseLandmark.RIGHT_WRIST
            ],
            width,
            height
        )

        # =================================================
        # CENTERS
        # =================================================

        shoulder_center = midpoint(
            left_shoulder,
            right_shoulder
        )

        hip_center = midpoint(
            left_hip,
            right_hip
        )

        body_center = midpoint(
            shoulder_center,
            hip_center
        )

        head_center = nose

        body_centers.append(
            body_center
        )

        head_centers.append(
            head_center
        )

        # =================================================
        # SHOULDER BALANCE
        # =================================================

        shoulder_width = max(
            distance(
                left_shoulder,
                right_shoulder
            ),
            1
        )

        shoulder_y_difference = abs(
            left_shoulder[1]
            - right_shoulder[1]
        )

        shoulder_tilt_ratio = (
            shoulder_y_difference
            / shoulder_width
        )

        shoulder_tilts.append(
            shoulder_tilt_ratio
        )

        # =================================================
        # TORSO LEAN
        # =================================================

        torso_dx = abs(
            shoulder_center[0]
            - hip_center[0]
        )

        torso_dy = abs(
            shoulder_center[1]
            - hip_center[1]
        )

        torso_angle = math.degrees(
            math.atan2(
                torso_dx,
                max(
                    torso_dy,
                    1
                )
            )
        )

        torso_angles.append(
            torso_angle
        )

        # =================================================
        # BODY MOVEMENT
        # =================================================

        current_body_movement = 0

        if previous_body_center is not None:

            current_body_movement = (
                distance(
                    body_center,
                    previous_body_center
                )
                / max(
                    width,
                    1
                )
            )

            body_movements.append(
                current_body_movement
            )

        previous_body_center = body_center

        # =================================================
        # HEAD MOVEMENT
        # =================================================

        current_head_movement = 0

        if previous_head_center is not None:

            current_head_movement = (
                distance(
                    head_center,
                    previous_head_center
                )
                / max(
                    width,
                    1
                )
            )

            head_movements.append(
                current_head_movement
            )

        previous_head_center = head_center

        # =================================================
        # HAND MOVEMENT
        # =================================================

        current_hand_movement = 0

        if (
            previous_left_wrist is not None
            and previous_right_wrist is not None
        ):

            left_hand_change = distance(
                left_wrist,
                previous_left_wrist
            )

            right_hand_change = distance(
                right_wrist,
                previous_right_wrist
            )

            current_hand_movement = (
                (
                    left_hand_change
                    + right_hand_change
                )
                / 2
                / max(
                    width,
                    1
                )
            )

            hand_movements.append(
                current_hand_movement
            )

        previous_left_wrist = left_wrist
        previous_right_wrist = right_wrist

        # =================================================
        # ISSUE CANDIDATES
        # =================================================

        # -------------------------------------------------
        # SHOULDER ISSUE
        # -------------------------------------------------

        if shoulder_tilt_ratio > 0.10:

            issue_candidates.append({
                "type": "shoulder_imbalance",
                "timestamp": timestamp,
                "frame": frame.copy(),
                "landmarks": [
                    landmark_to_pixel(
                        point,
                        width,
                        height
                    )
                    for point in landmarks
                ],
                "severity": (
                    "high"
                    if shoulder_tilt_ratio > 0.18
                    else "medium"
                ),
                "value": shoulder_tilt_ratio
            })

        # -------------------------------------------------
        # TORSO LEAN
        # -------------------------------------------------

        if torso_angle > 15:

            issue_candidates.append({
                "type": "torso_lean",
                "timestamp": timestamp,
                "frame": frame.copy(),
                "landmarks": [
                    landmark_to_pixel(
                        point,
                        width,
                        height
                    )
                    for point in landmarks
                ],
                "severity": (
                    "high"
                    if torso_angle > 25
                    else "medium"
                ),
                "value": torso_angle
            })

        # -------------------------------------------------
        # LARGE BODY MOVEMENT
        # -------------------------------------------------

        if current_body_movement > 0.045:

            issue_candidates.append({
                "type": "body_movement",
                "timestamp": timestamp,
                "frame": frame.copy(),
                "landmarks": [
                    landmark_to_pixel(
                        point,
                        width,
                        height
                    )
                    for point in landmarks
                ],
                "severity": (
                    "high"
                    if current_body_movement > 0.075
                    else "medium"
                ),
                "value": current_body_movement
            })

        # -------------------------------------------------
        # EXCESSIVE HEAD MOVEMENT
        # -------------------------------------------------

        if current_head_movement > 0.045:

            issue_candidates.append({
                "type": "head_movement",
                "timestamp": timestamp,
                "frame": frame.copy(),
                "landmarks": [
                    landmark_to_pixel(
                        point,
                        width,
                        height
                    )
                    for point in landmarks
                ],
                "severity": (
                    "high"
                    if current_head_movement > 0.075
                    else "medium"
                ),
                "value": current_head_movement
            })

        # -------------------------------------------------
        # EXCESSIVE HAND MOVEMENT
        # -------------------------------------------------

        if current_hand_movement > 0.07:

            issue_candidates.append({
                "type": "hand_movement",
                "timestamp": timestamp,
                "frame": frame.copy(),
                "landmarks": [
                    landmark_to_pixel(
                        point,
                        width,
                        height
                    )
                    for point in landmarks
                ],
                "severity": "medium",
                "value": current_hand_movement
            })

        frame_index += 1

    # =====================================================
    # CLEANUP
    # =====================================================

    pose.close()
    cap.release()

    # =====================================================
    # VALIDATION
    # =====================================================

    if pose_detected_frames == 0:

        raise ValueError(
            "No person could be detected clearly in the video. "
            "Please upload a video where your upper body is visible."
        )

    # =====================================================
    # AVERAGES
    # =====================================================

    avg_shoulder_tilt = safe_mean(
        shoulder_tilts
    )

    avg_torso_angle = safe_mean(
        torso_angles
    )

    avg_body_movement = safe_mean(
        body_movements
    )

    avg_head_movement = safe_mean(
        head_movements
    )

    avg_hand_movement = safe_mean(
        hand_movements
    )

    # =====================================================
    # POSTURE SCORE
    # =====================================================

    shoulder_penalty = (
        avg_shoulder_tilt
        * 220
    )

    torso_penalty = (
        avg_torso_angle
        * 1.6
    )

    posture_score = round(
        clamp(
            100
            - shoulder_penalty
            - torso_penalty
        )
    )

    # =====================================================
    # BODY LANGUAGE SCORE
    # =====================================================

    movement_penalty = clamp(
        avg_body_movement
        * 600,
        0,
        35
    )

    head_penalty = clamp(
        avg_head_movement
        * 450,
        0,
        20
    )

    hand_penalty = clamp(
        max(
            0,
            avg_hand_movement - 0.035
        )
        * 250,
        0,
        15
    )

    body_language_score = round(
        clamp(
            100
            - movement_penalty
            - head_penalty
            - hand_penalty
        )
    )

    # =====================================================
    # CONFIDENCE
    # =====================================================

    confidence_score = round(
        clamp(
            posture_score * 0.55
            + body_language_score * 0.45
        )
    )

    # =====================================================
    # OVERALL
    # =====================================================

    overall_score = round(
        clamp(
            posture_score * 0.45
            + body_language_score * 0.30
            + confidence_score * 0.25
        )
    )

    # =====================================================
    # PERFORMANCE LABEL
    # =====================================================

    if overall_score >= 85:

        performance = "strong"

    elif overall_score >= 70:

        performance = "good"

    elif overall_score >= 50:

        performance = "developing"

    else:

        performance = "needs improvement"

    # =====================================================
    # STRENGTHS
    # =====================================================

    strengths = []

    if posture_score >= 80:

        strengths.append({
            "title": "Stable Posture",
            "description": (
                "Your upper body remained "
                "relatively stable during "
                "the analyzed portions of "
                "the interview."
            )
        })

    if avg_shoulder_tilt < 0.08:

        strengths.append({
            "title": "Balanced Shoulders",
            "description": (
                "Your shoulders generally "
                "remained at a similar height."
            )
        })

    if body_language_score >= 80:

        strengths.append({
            "title": "Controlled Movement",
            "description": (
                "Your body movement was "
                "generally controlled rather "
                "than continuously distracting."
            )
        })

    if avg_head_movement < 0.035:

        strengths.append({
            "title": "Stable Head Position",
            "description": (
                "Your head position remained "
                "reasonably stable while speaking."
            )
        })

    if not strengths:

        strengths.append({
            "title": "Clear Physical Presence",
            "description": (
                "Your body was visible clearly "
                "enough for posture and "
                "movement analysis."
            )
        })

    # =====================================================
    # IMPROVEMENTS
    # =====================================================

    improvements = []

    if posture_score < 80:

        improvements.append({
            "title": "Improve Posture Consistency",
            "description": (
                "Maintain a more upright and "
                "consistent sitting position "
                "throughout the interview."
            )
        })

    if avg_shoulder_tilt >= 0.08:

        improvements.append({
            "title": "Keep Shoulders Balanced",
            "description": (
                "Try to keep both shoulders "
                "relaxed and at a similar level."
            )
        })

    if avg_torso_angle >= 12:

        improvements.append({
            "title": "Reduce Forward or Side Lean",
            "description": (
                "Keep your torso more aligned "
                "above your hips instead of "
                "leaning for long periods."
            )
        })

    if avg_body_movement >= 0.035:

        improvements.append({
            "title": "Reduce Unnecessary Movement",
            "description": (
                "Use intentional movement while "
                "speaking and avoid repeatedly "
                "shifting your body."
            )
        })

    if avg_head_movement >= 0.035:

        improvements.append({
            "title": "Keep Head Movement Controlled",
            "description": (
                "Use natural head movement, "
                "but avoid sudden or repeated "
                "large movements."
            )
        })

    if avg_hand_movement >= 0.055:

        improvements.append({
            "title": "Use More Controlled Gestures",
            "description": (
                "Keep hand gestures natural "
                "and connected to what you "
                "are explaining."
            )
        })

    # =====================================================
    # IMPORTANT MOMENTS
    # =====================================================

    # Group candidates by issue type.
    grouped = {}

    for candidate in issue_candidates:

        issue_type = candidate["type"]

        if issue_type not in grouped:
            grouped[issue_type] = []

        grouped[issue_type].append(
            candidate
        )

    # -----------------------------------------------------
    # Sort each group by severity/value
    # -----------------------------------------------------

    for issue_type in grouped:

        grouped[issue_type].sort(
            key=lambda item: item["value"],
            reverse=True
        )

    # =====================================================
    # CREATE FINAL EVIDENCE
    # =====================================================

    issues = []

    issue_definitions = {

        "shoulder_imbalance": {
            "title": "Uneven Shoulder Position",
            "whatHappened": (
                "Your shoulders became noticeably "
                "uneven at this moment."
            ),
            "whyItMatters": (
                "Uneven shoulder positioning can "
                "make your physical presence look "
                "less balanced during an interview."
            ),
            "howToImprove": (
                "Relax both shoulders and keep "
                "them approximately level."
            ),
            "expectedDescription": (
                "The expected position is an "
                "upright torso with relaxed, "
                "approximately level shoulders."
            )
        },

        "torso_lean": {
            "title": "Unstable Sitting Posture",
            "whatHappened": (
                "Your upper body moved away "
                "from a stable upright position."
            ),
            "whyItMatters": (
                "Extended leaning can make your "
                "interview posture look less stable "
                "and less engaged."
            ),
            "howToImprove": (
                "Keep your spine upright and "
                "position your shoulders naturally "
                "above your hips."
            ),
            "expectedDescription": (
                "The expected position is an "
                "upright torso with the shoulders "
                "reasonably aligned over the hips."
            )
        },

        "body_movement": {
            "title": "Large Body Movement",
            "whatHappened": (
                "Your body position changed "
                "significantly during this moment."
            ),
            "whyItMatters": (
                "Repeated large movements can "
                "be distracting when answering "
                "interview questions."
            ),
            "howToImprove": (
                "Keep your torso stable and "
                "let movement support your answer "
                "rather than distract from it."
            ),
            "expectedDescription": (
                "The expected behavior is a stable "
                "seated position with intentional "
                "natural movement."
            )
        },

        "head_movement": {
            "title": "Sudden Head Movement",
            "whatHappened": (
                "Your head position changed "
                "quickly compared with nearby frames."
            ),
            "whyItMatters": (
                "Large or repeated head movements "
                "can reduce the impression of "
                "calm and controlled communication."
            ),
            "howToImprove": (
                "Keep head movement natural and "
                "use smaller movements while "
                "listening and answering."
            ),
            "expectedDescription": (
                "The expected behavior is a "
                "comfortable, stable head position "
                "with natural movement."
            )
        },

        "hand_movement": {
            "title": "Large Hand Movement",
            "whatHappened": (
                "Your hands moved significantly "
                "during this part of the video."
            ),
            "whyItMatters": (
                "Very large or frequent gestures "
                "can become distracting."
            ),
            "howToImprove": (
                "Use deliberate hand gestures "
                "that support the point you are making."
            ),
            "expectedDescription": (
                "The expected behavior is relaxed "
                "hands with controlled, purposeful gestures."
            )
        }
    }

    # -----------------------------------------------------
    # Select maximum 2 important moments per issue type
    # -----------------------------------------------------

    for issue_type, candidates in grouped.items():

        selected = candidates[:2]

        definition = issue_definitions[
            issue_type
        ]

        for candidate in selected:

            evidence = save_evidence_pair(
                candidate["frame"],
                candidate["landmarks"],
                candidate["timestamp"],
                issue_type,
                definition["title"]
            )

            issues.append({

                "id": uuid.uuid4().hex,

                "type": issue_type,

                "timestamp": round(
                    candidate["timestamp"],
                    1
                ),

                "title": definition["title"],

                "severity": candidate["severity"],

                "image": evidence["actualImage"],

                "actualImage": evidence["actualImage"],

                "expectedImage": evidence["expectedImage"],

                "whatHappened": (
                    definition["whatHappened"]
                ),

                "whyItMatters": (
                    definition["whyItMatters"]
                ),

                "howToImprove": (
                    definition["howToImprove"]
                ),

                "expectedDescription": (
                    definition["expectedDescription"]
                ),

                "measuredValue": round(
                    float(candidate["value"]),
                    4
                )
            })

    # =====================================================
    # SORT MOMENTS BY TIMESTAMP
    # =====================================================

    issues.sort(
        key=lambda item: item["timestamp"]
    )

    # =====================================================
    # KEY PATTERNS
    # =====================================================

    key_patterns = []

    issue_counts = {}

    for issue in issues:

        issue_type = issue["type"]

        issue_counts[issue_type] = (
            issue_counts.get(
                issue_type,
                0
            )
            + 1
        )

    pattern_titles = {

        "shoulder_imbalance":
            "Uneven Shoulder Position",

        "torso_lean":
            "Inconsistent Sitting Posture",

        "body_movement":
            "Frequent Body Movement",

        "head_movement":
            "Sudden Head Movement",

        "hand_movement":
            "Large Hand Gestures"
    }

    for issue_type, count in issue_counts.items():

        key_patterns.append({
            "title": pattern_titles.get(
                issue_type,
                issue_type
            ),
            "count": count,
            "severity": (
                "high"
                if any(
                    issue["severity"] == "high"
                    and issue["type"] == issue_type
                    for issue in issues
                )
                else "medium"
            )
        })

    # =====================================================
    # METRICS
    # =====================================================

    metrics = {

        "posture": posture_score,

        "bodyLanguage": body_language_score,

        "confidence": confidence_score,

        # These are intentionally NOT fake percentages.
        # They are marked unavailable until dedicated
        # face/eye models are added.
        "eyeContact": None,

        "facialExpression": None,

        "communication": None,

        "headMovement": round(
            clamp(
                100
                - (
                    avg_head_movement
                    * 500
                )
            )
        ),

        "handGestures": round(
            clamp(
                100
                - (
                    avg_hand_movement
                    * 350
                )
            )
        )
    }

    # =====================================================
    # SUMMARY
    # =====================================================

    summary = (
        f"The video analysis reviewed "
        f"{pose_detected_frames} frames with "
        f"a detectable person. "
    )

    if issues:

        summary += (
            f"{len(issues)} important moment(s) "
            f"were identified from the analyzed "
            f"video and saved as visual evidence."
        )

    else:

        summary += (
            "No major posture or movement "
            "problem was detected in the "
            "analyzed frames."
        )

    # =====================================================
    # FINAL RESPONSE
    # =====================================================

    return {

        "success": True,

        "videoInfo": {

            "duration": round(
                duration,
                1
            ),

            "fps": round(
                fps,
                1
            ),

            "resolution": (
                f"{width}x{height}"
            ),

            "analyzedFrames":
                analyzed_frames,

            "poseDetectedFrames":
                pose_detected_frames,

            "analysisRate":
                "approximately 3 frames/sec"
        },

        "overallScore":
            overall_score,

        "performance":
            performance,

        "summary":
            summary,

        "metrics":
            metrics,

        # Top-level values kept for
        # frontend compatibility.
        "posture":
            posture_score,

        "bodyLanguage":
            body_language_score,

        "confidence":
            confidence_score,

        "eyeContact":
            None,

        "facialExpression":
            None,

        "communication":
            None,

        "headMovement":
            metrics["headMovement"],

        "handGestures":
            metrics["handGestures"],

        "strengths":
            strengths,

        "improvements":
            improvements,

        "issues":
            issues,

        "keyPatterns":
            key_patterns
    }


# =========================================================
# UPLOAD + ANALYZE
# =========================================================

@app.post("/analyze-video")
async def analyze_video(
    video: UploadFile = File(...)
):

    # =====================================================
    # VALIDATE
    # =====================================================

    if (
        video.content_type
        not in ALLOWED_VIDEO_TYPES
    ):

        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported video format. "
                "Please upload MP4, WEBM, MOV or AVI."
            )
        )

    # =====================================================
    # UNIQUE VIDEO FILE
    # =====================================================

    original_filename = (
        video.filename
        or "video.mp4"
    )

    extension = (
        Path(
            original_filename
        )
        .suffix
        .lower()
    )

    if not extension:
        extension = ".mp4"

    video_id = uuid.uuid4().hex

    video_path = (
        UPLOAD_DIR
        / f"{video_id}{extension}"
    )

    # =====================================================
    # SAVE UPLOAD
    # =====================================================

    try:

        with open(
            video_path,
            "wb"
        ) as buffer:

            while True:

                chunk = await video.read(
                    1024 * 1024
                )

                if not chunk:
                    break

                buffer.write(
                    chunk
                )

    except Exception as error:

        if video_path.exists():

            try:
                video_path.unlink()
            except Exception:
                pass

        raise HTTPException(
            status_code=500,
            detail=(
                f"Unable to save video: "
                f"{str(error)}"
            )
        )

    # =====================================================
    # ANALYZE
    # =====================================================

    try:

        result = analyze_video_file(
            video_path
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:

        print(
            "VIDEO ANALYSIS ERROR:",
            repr(error)
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Video analysis failed: "
                f"{str(error)}"
            )
        )

    finally:

        # -------------------------------------------------
        # Delete original uploaded video.
        # Evidence screenshots remain.
        # -------------------------------------------------

        if video_path.exists():

            try:
                video_path.unlink()

            except Exception:
                pass