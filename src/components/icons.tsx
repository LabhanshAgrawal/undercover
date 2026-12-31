type IconProps = { path: string; size?: number };

function Icon({ path, size = 24 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

export const PlusIcon = () => <Icon path="M12 5v14M5 12h14" />;
export const MinusIcon = () => <Icon path="M5 12h14" />;
export const GripIcon = () => <Icon path="M5 9h14M5 15h14" size={20} />;
export const CloseIcon = () => <Icon path="M6 6l12 12M18 6L6 18" size={20} />;

/** Hat and glasses: the game's mark. */
export const SpyIcon = ({ size = 32 }: { size?: number }) => (
  <Icon
    size={size}
    path="M3 11h18M6 11l1.6-5.4a1.5 1.5 0 0 1 2-1l1.6.6a2.3 2.3 0 0 0 1.6 0l1.6-.6a1.5 1.5 0 0 1 2 1L18 11M10 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM10 16.5a2.5 2.5 0 0 1 4 0"
  />
);
