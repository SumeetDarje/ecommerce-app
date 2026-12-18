export default function ComingSoon({ title, stage }) {
  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center gap-2 text-center">
      <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
      <p className="text-slate-600">This page will be built in {stage}.</p>
    </div>
  );
}