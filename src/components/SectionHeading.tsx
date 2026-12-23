export function SectionHeading({ id, title, text }: { id: string; title: string; text?: string }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className="wide text-[clamp(1.8rem,3.6vw,2.9rem)]">
        {title}
      </h2>
      {text && <p className="mt-4 max-w-2xl text-lg text-mute">{text}</p>}
    </div>
  );
}
