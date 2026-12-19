const SERVICES = [
  {
    title: "Book an appointment",
    example: "“I'd like to see a dermatologist this Friday.”",
    icon: (
      <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm7 10v4m-2-2h4" />
    ),
  },
  {
    title: "Cancel or reschedule",
    example: "“Can you move my appointment to next week?”",
    icon: (
      <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm5 10 4 4m0-4-4 4" />
    ),
  },
  {
    title: "Doctor availability",
    example: "“Is the cardiologist free tomorrow morning?”",
    icon: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l3 2" />,
  },
  {
    title: "Follow-up visits",
    example: "“I need a follow-up after my last visit.”",
    icon: <path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-1v5l3 2" />,
  },
];

/** Example requests shown before the call starts. */
export default function ServicesList() {
  return (
    <>
      <h2 className="text-sm font-semibold text-slate-900">What you can ask</h2>
      <ul className="mt-4 grid gap-3">
        {SERVICES.map((service) => (
          <li key={service.title} className="flex gap-3 rounded-2xl bg-slate-50 p-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                {service.icon}
              </svg>
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-slate-900">{service.title}</p>
              <p className="mt-0.5 text-sm text-slate-500">{service.example}</p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
