const Title = ({ title, subTitle, align = "center" }) => {
  const isLeft = align === "left";

  return (
    <div
      className={`flex flex-col ${
        isLeft ? "items-start text-left" : "items-center text-center"
      }`}
    >
      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
        {title}
      </h2>
      {subTitle && (
        <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-2xl leading-relaxed">
          {subTitle}
        </p>
      )}
    </div>
  );
};

export default Title;
