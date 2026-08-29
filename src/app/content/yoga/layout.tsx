import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "瑜伽与冥想文稿 - 清净心",
  description: "整理自邮件资料的瑜伽、正念、呼吸、太极与放松练习笔记。",
}

export default function YogaLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
