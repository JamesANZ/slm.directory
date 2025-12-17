import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";

interface Resource {
  title: string;
  description: string;
  url: string;
}

export default function Resources() {
  const educationResources: Resource[] = [
    {
      title: "Build Your Own Small Language Model (Google)",
      description:
        "Free course covering both theoretical concepts and practical coding exercises for building SLMs",
      url: "https://www.classcentral.com/course/google-skills-build-your-own-small-language-model-488542",
    },
    {
      title: "Small Language Models Course",
      description:
        "Beginner-friendly course exploring SLM fundamentals, architecture, training, and applications",
      url: "https://www.learnbasictech.org/course/small-language-models-course",
    },
    {
      title: "MIT Media Lab - Little Language Models",
      description:
        "Educational initiative helping children (ages 8-16) explore and build small-scale AI models",
      url: "https://www.media.mit.edu/projects/little-language-models-coco/overview",
    },
    {
      title: "Building A Small Language Model from Scratch",
      description:
        "Practical guide from neural network fundamentals to implementing a complete SLM",
      url: "https://leanpub.com/buildingasmalllanguagemodelfromscratch",
    },
    {
      title: "GitHub - LLM-tutorial",
      description:
        "Simple tutorial on creating small(-ish) LLMs with code examples",
      url: "https://github.com/saforem2/LLM-tutorial",
    },
  ];

  const articleResources: Resource[] = [
    {
      title:
        '"TinyStories: How Small Can Language Models Be and Still Speak Coherent English?"',
      description:
        "Research paper introducing TinyStories dataset for training small coherent language models",
      url: "https://arxiv.org/abs/2305.07759",
    },
    {
      title: '"SmolLM2: When Smol Goes Big"',
      description:
        "Research documenting state-of-the-art small language model development",
      url: "https://arxiv.org/abs/2502.02737",
    },
    {
      title: '"Can Small Language Models Revitalize Indigenous Languages?"',
      description: "Brookings article on using SLMs for language preservation",
      url: "https://www.brookings.edu/articles/can-small-language-models-revitalize-indigenous-languages",
    },
    {
      title: '"Tiny Language Models Come of Age"',
      description:
        "Quanta Magazine exploration of how smaller models are being trained effectively",
      url: "https://www.quantamagazine.org/tiny-language-models-thrive-with-gpt-4-as-a-teacher-20231005",
    },
    {
      title: '"What are Small Language Models (SLMs)"',
      description:
        "GeeksforGeeks in-depth article on SLM types, workings, and applications",
      url: "https://www.geeksforgeeks.org/nlp/what-are-small-language-models-slms",
    },
    {
      title: "Small Language Models | Thoughtworks",
      description:
        "Exploration of trade-offs, use cases, and implementation considerations for SLMs",
      url: "https://www.thoughtworks.com/en-us/insights/decoder/s/small-language-models",
    },
  ];

  const documentaryResources: Resource[] = [
    {
      title: '"How Small Language Models in AI Could Reform Education"',
      description:
        "TEDx Talk by Roger Basler de Roca on SLM potential in education",
      url: "https://www.classcentral.com/course/youtube-how-small-language-models-in-ai-could-reform-education-roger-basler-de-roca-tedxschaan-293253",
    },
    {
      title: '"Build a Small Language Model (SLM) From Scratch"',
      description:
        "Comprehensive video tutorial by Dr. Raj Gandekar on building a functional SLM",
      url: "https://www.youtube.com",
    },
    {
      title: '"Kids Are Learning How to Make Their Own Little Language Models"',
      description:
        "MIT Media Lab article/video on children building small-scale language models",
      url: "https://www.media.mit.edu/articles/kids-are-learning-how-to-make-their-own-little-language-models",
    },
  ];

  const guideResources: Resource[] = [
    {
      title: "Ollama Documentation",
      description:
        "Guide to running small and large language models locally on your machine",
      url: "https://ollama.ai",
    },
    {
      title: "LM Studio Guide",
      description:
        "Desktop app for discovering, downloading, and running local LLMs including small models",
      url: "https://lmstudio.ai",
    },
    {
      title: "Small Models, Big Support Framework",
      description:
        "Stanford SCALE guide on leveraging small, locally deployed LLMs for educational content creation",
      url: "https://scale.stanford.edu/ai/repository/small-models-big-support-local-llm-framework-teacher-centric-content-creation-and",
    },
    {
      title: "Implementing SLMs for Education in Underserved Communities",
      description:
        "Step-by-step guide on deploying SLMs in resource-limited educational settings",
      url: "https://www.linkedin.com",
    },
    {
      title: '"Distilling Step-by-Step" Paper',
      description:
        "Guide on training smaller models that outperform larger ones with less training data",
      url: "https://arxiv.org/abs/2305.02301",
    },
    {
      title: "Hugging Face Small Language Models",
      description:
        "Documentation and model hub for popular small language models like Phi-3, Mistral 7B, Qwen",
      url: "https://huggingface.co",
    },
  ];

  const renderResourceCard = (resource: Resource, index: number) => (
    <div key={index} className="model-card">
      <h3 className="model-name">{resource.title}</h3>
      <p className="model-description">{resource.description}</p>
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="model-link"
      >
        Visit Resource →
      </a>
    </div>
  );

  return (
    <>
      <Head>
        <title>Resources - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function (h, o, t, j, a, r) {
                h.hj =
                  h.hj ||
                  function () {
                    (h.hj.q = h.hj.q || []).push(arguments);
                  };
                h._hjSettings = { hjid: 6600979, hjsv: 6 };
                a = o.getElementsByTagName("head")[0];
                r = o.createElement("script");
                r.async = 1;
                r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
                a.appendChild(r);
              })(window, document, "https://static.hotjar.com/c/hotjar-", ".js?sv=");
            `,
          }}
        />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>SLM Resources</h1>
          <p className="tagline">
            Curated resources for learning about and working with Small Language
            Models
          </p>
          <nav className="main-nav">
            <Link href="/" className="nav-link">
              ← Home
            </Link>
          </nav>
        </div>

        <main>
          <section className="search-section">
            <h2>Education & Learning Resources</h2>
            <p className="browse-intro">
              Courses, tutorials, and educational materials to help you learn
              about Small Language Models from the ground up.
            </p>
            <div className="results-container">
              {educationResources.map((resource, index) =>
                renderResourceCard(resource, index),
              )}
            </div>
          </section>

          <section className="search-section">
            <h2>Articles</h2>
            <p className="browse-intro">
              Research papers, blog posts, and articles exploring Small Language
              Models, their applications, and the latest developments.
            </p>
            <div className="results-container">
              {articleResources.map((resource, index) =>
                renderResourceCard(resource, index),
              )}
            </div>
          </section>

          <section className="search-section">
            <h2>Documentaries</h2>
            <p className="browse-intro">
              Videos, talks, and documentary-style content about Small Language
              Models and their impact.
            </p>
            <div className="results-container">
              {documentaryResources.map((resource, index) =>
                renderResourceCard(resource, index),
              )}
            </div>
          </section>

          <section className="search-section">
            <h2>Guides</h2>
            <p className="browse-intro">
              Practical guides, documentation, and step-by-step tutorials for
              using and deploying Small Language Models.
            </p>
            <div className="results-container">
              {guideResources.map((resource, index) =>
                renderResourceCard(resource, index),
              )}
            </div>
          </section>
        </main>

        <footer>
          <p>SLM Directory &copy; 2025</p>
        </footer>
      </div>
    </>
  );
}
