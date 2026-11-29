import Navbar from "../components/usuables/Navbar"
import LandingPage from "../section/LandingPage"

const Home = () => {
    return (
        <div className="w-full min-h-screen bg-black">
            <Navbar />
            <section className="pt-17">
                <LandingPage />

            </section>

        </div>
    )
}

export default Home;