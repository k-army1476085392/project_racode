import { errorResponse, pushKeys, serviceClient } from "@/lib/server/push"

/** 기기에서 알림을 켤 때 쓰는 공개 열쇠. 누가 봐도 괜찮은 값입니다. */
export async function GET() {
  try {
    const { public_key } = await pushKeys(serviceClient())
    return Response.json({ key: public_key })
  } catch (error) {
    return errorResponse(error)
  }
}
