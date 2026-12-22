type PageTitleProps = {
  title: string;
  about?: string;
};

/** A page's name, set large on white. */
export function PageTitle({ title, about }: PageTitleProps) {
  return (
    <header className="mx-auto w-full max-w-[1400px] px-4 pb-6 pt-8 sm:px-8 sm:pb-8 sm:pt-14">
      <h1 className="font-display text-[clamp(2.75rem,5vw,5rem)] leading-none tracking-[-0.02em]">
        {title}
      </h1>
      {about ? <p className="mt-4 max-w-xl text-lg text-muted">{about}</p> : null}
    </header>
  );
}
