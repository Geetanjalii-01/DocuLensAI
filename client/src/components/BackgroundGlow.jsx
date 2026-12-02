// Purpose: Renders the ambient background lighting behind the workspace.

function BackgroundGlow() {
  return (
    <>
      <div className="absolute left-[-100px] top-[-120px] h-[300px] w-[300px] rounded-full bg-[var(--dl-accent-soft)] opacity-45 blur-[120px]"></div>

      <div className="absolute bottom-[-120px] right-[-100px] h-[300px] w-[300px] rounded-full bg-[var(--dl-glow-secondary)] opacity-55 blur-[120px]"></div>
    </>
  );
}

export default BackgroundGlow;