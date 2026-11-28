export default function Home() {
  return (
    <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
      <div className="text-center space-y-6">
        <h1 className="text-5xl font-bold tracking-tight">
          Commerce<span className="text-blue-400">OS</span>
        </h1>
        <p className="text-gray-400 text-lg max-w-xl mx-auto">
          Multi-Agent AI Control Plane for E-Commerce
        </p>
        <div className="flex gap-3 justify-center flex-wrap text-sm">
          {["Concierge", "Merchant Co-Pilot", "Ops & Pricing", "Fulfillment & CX", "Sentinel"].map(
            (agent) => (
              <span
                key={agent}
                className="px-3 py-1 rounded-full border border-gray-700 text-gray-300"
              >
                {agent}
              </span>
            )
          )}
        </div>
        <p className="text-gray-600 text-xs">Team Irregulars — Hackathon 2026</p>
      </div>
    </div>
  );
}
