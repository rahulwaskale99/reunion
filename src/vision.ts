import { FaceDetector, FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { clamp } from './photos'

const base = new URL('./', location.href)
const files = FilesetResolver.forVisionTasks(new URL('wasm', base).href)
async function initFaces() {
  return FaceDetector.createFromOptions(await files, {
    baseOptions: { modelAssetPath: new URL('models/face.tflite', base).href },
    minDetectionConfidence: 0.47,
  })
}
async function initPose() {
  return PoseLandmarker.createFromOptions(await files, {
    baseOptions: { modelAssetPath: new URL('models/pose.task', base).href },
    minPoseDetectionConfidence: 0.4,
    numPoses: 1,
  })
}
let faces: ReturnType<typeof initFaces> | undefined
let body: ReturnType<typeof initPose> | undefined
export async function locate(img: HTMLImageElement) {
  const detector = await (faces ??= initFaces())
  const found = detector
    .detect(img)
    .detections.flatMap(({ boundingBox: b }) =>
      b
        ? [
            {
              x: clamp((b.originX + b.width / 2) / img.width, 0.03, 0.97),
              y: clamp((b.originY + b.height / 2) / img.height),
            },
          ]
        : [],
    )
    .slice(0, 8)
    .sort((a, b) => a.x - b.x)
  return found.filter((p, i) => !i || p.x - found[i - 1].x > 0.055)
}
export async function guide(ref: HTMLImageElement) {
  const model = await (body ??= initPose())
  const target = model.detect(ref).landmarks[0]
  if (!target) return
  const points = [0, 2, 5, 7, 8, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28].filter(
    (i) => target[i].visibility > 0.55,
  )
  if (points.length < 3) return
  return (frame: HTMLCanvasElement) => {
    const live = model.detect(frame).landmarks[0]
    if (!live) return 'Step into frame'
    const delta =
      points.reduce((sum, i) => {
        const t = target[i],
          p = live[i]
        return sum + (p.visibility < 0.4 ? 0.35 : Math.min(0.4, Math.hypot(t.x - p.x, t.y - p.y)))
      }, 0) / points.length
    const score = Math.round(100 * clamp(1 - delta * 2.7))
    if (score >= 85) return score + '% · Hold that pose'
    const x = target[0].x - live[0].x,
      y = target[0].y - live[0].y
    return (
      score +
      '% · ' +
      (Math.abs(x) > 0.09
        ? x > 0
          ? 'Move right'
          : 'Move left'
        : Math.abs(y) > 0.09
          ? y > 0
            ? 'Move down'
            : 'Move up'
          : 'Match the outline')
    )
  }
}
