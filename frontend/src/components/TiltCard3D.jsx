// Calm, tactile card wrapper replacing the previous 3D perspective tilt.
// Keeps the TiltCard3D export name for backwards compatibility across views.
export default function TiltCard3D({
  children,
  className = "",
  onClick,
  style,
}) {
  return (
    <div
      onClick={onClick}
      style={style}
      className={`card-warm relative ${className}`}
    >
      {children}
    </div>
  );
}
