import Image from "next/image";

export const Loading = () => {
  return (
    <div className="h-full w-full flex flex-col justify-center items-center bg-[#F7F7F5]">
      <div className="relative flex items-center justify-center">
        <div className="absolute -inset-8 rounded-full bg-teal-500/15 blur-2xl animate-pulse" />
        <Image
          src="/logo.svg"
          alt="SketchFlow Logo"
          width={84}
          height={84}
          className="relative animate-pulse duration-700 drop-shadow-md"
        />
      </div>
      <p className="mt-5 text-sm font-semibold text-slate-600 tracking-tight">
        Preparing SketchFlow...
      </p>
    </div>
  );
};
