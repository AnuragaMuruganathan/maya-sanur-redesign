import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Rooms from "@/components/Rooms";
import Experiences from "@/components/Experiences";
import Newsletter from "@/components/Newsletter";
import Pic from "@/components/Pic";
import Reveal from "@/components/Reveal";
import Sky from "@/components/Sky";
import Smooth from "@/components/Smooth";
import { BOOK, DINING, OFFERS, SITE } from "@/components/data";

const ext = { target: "_blank", rel: "noopener" } as const;

export default function Page() {
  return (
    <>
      <Sky />
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />

        <Rooms />

        <section id="wellness" className="sec well" data-rest="1" data-tone="dark" data-head="#0d4552" tabIndex={-1} aria-labelledby="well-h">
          <div className="well-yoga" data-morph="sun"><Pic name="yoga" alt="Five people in warrior pose on the beachfront lawn at sunrise" /></div>
          <div className="well-copy ink">
            <h2 id="well-h" data-rise>Wellness <br />&amp; Spa</h2>
            <div className="well-list" data-flow>
              <a href={`${SITE}/sanur/experience/yoga-sessions`} {...ext}><h3>Yoga</h3><p>Sun Salutation in the sea breeze</p></a>
              <a href={`${SITE}/sanur/spa`} {...ext}><h3>Spa</h3><p>Sensory journeys in a garden sanctuary</p></a>
              <a href={`${SITE}/sanur/facility/fitness-centre`} {...ext}><h3>Fitness</h3><p>State-of-the-art equipment</p></a>
            </div>
          </div>
          <div className="well-pair">
            <div data-morph="drop" data-at="0.2"><Pic name="spa" alt="Guest in a flower-filled stone bath facing a pool and the sea" /></div>
            <div data-morph="drop" data-at="0.5"><Pic name="fitness" alt="Fitness Centre with treadmills facing the garden" /></div>
          </div>
        </section>

        <section id="dining" className="sec dine" data-rest="1" data-tone="light" data-head="#fbf3c4" tabIndex={-1} aria-labelledby="dine-h">
          <div className="sec-top ink">
            <h2 id="dine-h" data-rise>Dining</h2>
            <a className="link" href={`${SITE}/sanur/restaurant`} {...ext}>All restaurants</a>
          </div>
          <div className="dine-row" tabIndex={0} role="group" aria-label="Restaurants and bars">
            {DINING.map((d, i) => (
              <article key={d.name}>
                <div className="dine-img" data-morph="leaf" data-at={(i * 0.22).toFixed(2)}><Pic name={d.img} alt={d.alt} /></div>
                <div className="ink">
                  <h3><a href={`${SITE}/sanur/restaurant/${d.slug}`} {...ext}>{d.name}</a></h3>
                  <p className="kind">{d.kind}</p>
                  <p className="hours">{d.hours}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="events" className="sec events" data-rest="1" data-tone="light" data-head="#ffffff" tabIndex={-1} aria-label="Weddings and meetings">
          <div className="ev-copy ink">
            <h2 data-rise>To Inspired Beginnings</h2>
            <p>Sea-view vows at the glass Pavilion. A reception for 190.</p>
            <a className="link" href={`${SITE}/sanur/wedding`} {...ext}>Plan a wedding</a>
          </div>
          <div className="ev-img" data-morph="tideR"><Pic name="wedding-lawn" alt="Wedding aisle lined with pink and orange flowers on the beachfront lawn" /></div>
          <div className="ev-img" data-morph="tideL" data-at="0.4"><Pic name="meeting-wide" alt="Boardroom with a U-shaped table and garden windows" /></div>
          <div className="ev-copy alt ink">
            <h2 data-rise>Meet at Maya</h2>
            <p>The Ballroom for 190. The Pavilion for 60.</p>
            <a className="link" href={`${SITE}/sanur/meeting`} {...ext}>Plan a meeting</a>
          </div>
        </section>

        <Experiences />

        <section id="offers" className="sec offers" data-rest="1" data-tone="dark" data-head="#2a2750" tabIndex={-1} aria-labelledby="offers-h">
          <div className="off-copy ink">
            <h2 id="offers-h" data-rise>Offers <br />&amp; Packages</h2>
            <div className="rewards-img" data-morph="sun"><Pic name="pool-m" alt="Guests in the beachfront pool at Maya Sanur" /></div>
            <div className="rewards">
              <h3>Unlimited perks with Maya Rewards</h3>
              <a className="btn" href="https://rewards.mayaresorts.com" {...ext}>Join Now</a>
            </div>
          </div>
          <ul className="off-list ink" data-flow>
            {OFFERS.map((o, i) => (
              <li key={o.name}>
                <a href={`${SITE}/sanur/offer/${o.slug}`} {...ext}>
                  <span className="off-img" data-morph="drop" data-at={(i * 0.2).toFixed(2)} data-leave="no"><Pic name={o.img} alt={o.alt} /></span>
                  <span className="off-txt"><strong>{o.name}</strong><span>{o.text}</span></span>
                  <span className="off-go">View Offer</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="reviews" className="sec reviews" data-rest="1" data-tone="dark" data-head="#171a35" tabIndex={-1} aria-labelledby="rev-h">
          <div className="rev-img" data-morph="horizon"><Pic name="pool-dusk" alt="The beachfront pool at dusk with lamplit trees and pavilions" /></div>
          <div className="rev-row ink">
            <div className="rev-score">
              <p><b>4.7</b></p>
              <h2 id="rev-h">{new Intl.NumberFormat("en").format(8798)} guest reviews</h2>
            </div>
            <blockquote><p>“The hotel is amazing!”</p><footer>Rebecca Goldman, Google</footer></blockquote>
            <blockquote><p>“It was just what I needed…”</p><footer>Michelle Ross, Google</footer></blockquote>
            <blockquote><p>“Excellent location, very friendly staff…”</p><footer>Rhian Davies, Google</footer></blockquote>
          </div>
        </section>

        <section id="location" className="sec loc" data-rest="1" data-tone="light" data-head="#ffffff" tabIndex={-1} aria-labelledby="loc-h">
          <div className="loc-map" data-morph="pin" data-zoom="no"><Pic name="map" alt="Map of south Bali with Maya Sanur marked on the east coast, near Denpasar and the airport" /></div>
          <div className="loc-copy ink">
            <h2 id="loc-h" data-rise>Our Location</h2>
            <dl data-flow>
              <div><dt>Sanur Beach</dt><dd>At the doorstep</dd></div>
              <div><dt>Airport</dt><dd>15&nbsp;km</dd></div>
              <div><dt>Denpasar</dt><dd>Bali’s largest market</dd></div>
            </dl>
            <address>Jalan Danau Tamblingan 89M, Sanur, Bali 80228</address>
            <p className="row">
              <a className="btn" href="https://g.page/mayasanur" {...ext}>Open in Google Maps</a>
              <a className="link" href={`${SITE}/sanur/location`} {...ext}>Getting here</a>
            </p>
          </div>
        </section>
      </main>

      <footer id="contact" className="sec foot" data-rest="1" data-tone="dark" data-head="#12303a" tabIndex={-1}>
        <div className="foot-img" data-morph="tideL" data-leave="no"><Pic name="beach" alt="Maya Sanur’s beach from above, with parasols, golden sand and an outrigger boat" /></div>
        <div className="foot-main ink">
          <h2 data-rise>Begin Your <br />Maya Journey</h2>
          <Newsletter />
          <div className="foot-cols">
            <div>
              <h3>Contact</h3>
              <a href="tel:+623618497800">+62 361 849 7800</a>
              <a href="https://wa.me/+6282286868330" {...ext}>WhatsApp</a>
              <a href="mailto:info@mayasanur.com">info@mayasanur.com</a>
            </div>
            <div>
              <h3>Follow</h3>
              <a href="https://instagram.com/mayasanur" {...ext}>Instagram</a>
              <a href="https://facebook.com/mayasanurbali" {...ext}>Facebook</a>
              <a href="https://sanurshop.mayaresorts.com" {...ext}>Online Shop</a>
            </div>
            <div>
              <h3>Maya Resorts</h3>
              <a href={`${SITE}/ubud`} {...ext}>Maya Ubud</a>
              <a href={`${SITE}/sustainability`} {...ext}>Sustainability</a>
              <a href={BOOK} {...ext}>Book Your Stay</a>
            </div>
          </div>
          <div className="foot-end">
            <span className="mr-logo" role="img" aria-label="Maya Resorts" />
            <small>© 2000–2026 Maya Resorts. All rights reserved. <a href={`${SITE}/sanur/page/privacy-policy`} {...ext}>Privacy Policy</a></small>
          </div>
        </div>
      </footer>
      <Smooth />
      <Reveal />
    </>
  );
}
