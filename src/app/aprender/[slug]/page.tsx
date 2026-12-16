import { notFound } from "next/navigation";
import { findLesson, LESSONS } from "@/lib/lessons/data";
import { LessonView } from "@/components/learn/LessonView";

export function generateStaticParams() {
  return LESSONS.map((lesson) => ({ slug: lesson.id }));
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = findLesson(slug);
  if (!lesson) notFound();
  return <LessonView id={lesson.id} />;
}
