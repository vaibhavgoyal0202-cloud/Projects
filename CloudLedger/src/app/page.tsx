import Workbench from '@/components/Workbench';

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Architecture &amp; FinOps Workbench</p>
          <h1>Model your workload before you commit.</h1>
          <p className="hero-sub">
            Shape 24-hour traffic, toggle residency and OS constraints, and compare
            IaaS, PaaS, SaaS, and on-premise hardware side by side with live elasticity
            and 36-month break-even curves.
          </p>
        </div>
      </section>

      <Workbench />
    </>
  );
}
