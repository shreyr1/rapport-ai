import { Link } from "react-router-dom";
import NoiseBackground from "../components/ui/noise-background";
import ToolsCarousel from "../components/ui/ToolsCarousel";
import HeroOrbitBackdrop from "../components/ui/HeroOrbitBackdrop";

const LandingPage = () => {
    return (
        <div className="w-full h-[calc(100vh-4.5rem)] bg-black px-2 py-2 ">
            <div className="relative w-full h-full overflow-hidden rounded-2xl bg-[linear-gradient(180deg,#729AA3_0%,#A8D5DE_20%,#D5EFF4_35%,#F5FCFD_48%,#FFFFFF_58%,#FDF7F9_68%,#F8DCE4_82%,#FBC6D2_100%)] flex flex-col justify-center items-center px-6 md:px-10">
                {/* Rotating Concentric Rings & Floating Tool Icons */}
                <HeroOrbitBackdrop />

                <div
                    className="relative z-10 max-w-5xl text-center flex flex-col items-center gap-7 -mt-10"
                    style={{ fontFamily: '"Plus Jakarta Sans", sans-serif' }}
                >
                    <h1 className="text-4xl sm:text-6xl md:text-[72px] font-bold md:leading-[75.6px] text-black tracking-[-0.03em]">
                        AI Based Project Management <br className="hidden md:block" />
                        System For Your Teams
                    </h1>

                    <p className="max-w-2xl text-base md:text-[19px] text-[#647084] font-normal leading-[1.6]">
                        From intelligent task automation and AI agents to real-time insights, we build
                        technology that helps your team collaborate smarter and deliver faster.
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-5">
                        <NoiseBackground
                            containerClassName="w-fit p-1.5 rounded-full shadow-sm"
                            gradientColors={[
                                "rgb(255, 100, 150)",
                                "rgb(100, 150, 255)",
                                "rgb(255, 200, 100)",
                            ]}
                        >
                            <Link
                                to="/register"
                                className="inline-flex items-center justify-center rounded-full bg-black px-7 py-3.5 text-sm font-semibold text-white shadow-[0px_2px_0px_0px_var(--color-neutral-950)_inset,0px_1px_0px_0px_var(--color-neutral-800)] transition-all duration-150 hover:bg-neutral-900 active:scale-98"
                            >
                                Explore Now &rarr;
                            </Link>
                        </NoiseBackground>

                        <NoiseBackground
                            containerClassName="w-fit p-1.5 rounded-full shadow-sm"
                            gradientColors={[
                                "rgb(114, 154, 163)",
                                "rgb(168, 213, 222)",
                                "rgb(251, 198, 210)",
                            ]}
                        >
                            <Link
                                to="/login"
                                className="inline-flex items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-black shadow-[0px_2px_0px_0px_var(--color-neutral-100)_inset,0px_1px_0px_0px_var(--color-neutral-300)] transition-all duration-150 hover:bg-neutral-50 active:scale-98"
                            >
                                Go to Dashboard
                            </Link>
                        </NoiseBackground>
                    </div>
                </div>

                {/* Bottom Tools Carousel — | divider aligns straight down from "AI Based", carousel runs to right edge */}
                <div className="absolute bottom-7 left-0 right-0 z-10 ">
                    <ToolsCarousel />
                </div>
            </div>
        </div>
    );
};

export default LandingPage;
