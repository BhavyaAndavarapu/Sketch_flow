import Image from "next/image";

export const EmptyFavorites = () => {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4">
      <div className="rounded-3xl bg-white border border-stone-200/90 shadow-sm p-8 sm:p-10 max-w-md w-full flex flex-col items-center">
        <Image
          src="/empty-favorites.svg"
          height={150}
          width={180}
          alt="No starred canvases"
        />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-5">
          No starred canvases yet
        </h2>
        <p className="text-slate-500 text-sm mt-2">
          Click the star icon on any canvas to pin it here for quick access
        </p>
      </div>
    </div>
  );
};
