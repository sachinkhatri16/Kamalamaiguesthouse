import { diningMenu } from '../data/site'

function DiningSection() {
  return (
    <section className="section dining" id="dining">
      <div className="container dining-grid">
        <div className="section-heading">
          <span className="section-label">Restaurant & Bar</span>
          <h2>Fresh food for guests and visitors.</h2>
          <p>Local ingredients, simple meals, and quick snacks prepared on request.</p>
        </div>

        <div className="menu-table">
          {diningMenu.map((section) => (
            <div className="menu-row" key={section.title}>
              <h3>{section.title}</h3>
              <ul>
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default DiningSection
