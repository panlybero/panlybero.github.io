export interface Profile {
  name: string;
  monogram: string;
  role: string;
  orgKicker: string;
  location: string;
  email: string;
  website: string;
  github: string;
  linkedin: string;
  cvUrl: string;
  photoUrl: string;
}

export interface ResearchPillar {
  label: string;
  title: string;
  description: string;
  topics: string[];
}

export interface ExperienceItem {
  company: string;
  location: string;
  position: string;
  period: string;
  summary: string;
  bullets: string[];
}

export interface EducationItem {
  institution: string;
  location: string;
  degree: string;
  period: string;
  note: string;
}

export interface TeachingItem {
  course: string;
  role: string;
  term: string;
  institution: string;
  topics: string;
}

export type PublicationCategory =
  | "Neurosymbolic AI"
  | "ML & Agents"
  | "ML for Science";

export interface Publication {
  id: string;
  title: string;
  authors: string;
  venue: string;
  venueShort: string;
  year: number;
  category: PublicationCategory;
  highlight: boolean;
  url: string;
  codeUrl?: string;
  image: string;
  abstract: string;
  bibtex: string;
}

export const profile: Profile = {
  name: "Panagiotis Lymperopoulos",
  monogram: "π^λ",
  role: "Software Engineer & AI Researcher at Google",
  orgKicker: "Google · NYC",
  location: "New York City, US",
  email: "panliberopoulos@gmail.com",
  website: "https://plympe.com",
  github: "https://github.com/panlybero",
  linkedin: "https://www.linkedin.com/in/panagiotis-lymperopoulos-34912b191/",
  cvUrl: "/CV.pdf",
  photoUrl: "/profile.webp",
};

export const pillars: ResearchPillar[] = [
  {
    label: "Current · Google NYC",
    title: "Agent Evals, Self-Improvement & Continual Learning",
    description:
      "Day-to-day work centers on two core challenges: (1) understanding what makes an agent evaluation trustworthy and high-signal—and how to create them at scale—and (2) leveraging the paper trail agents leave behind at large scale (trajectories, artifacts, pull requests) so they fail less and operate more efficiently.",
    topics: [
      "Agent Evaluations",
      "Self-Improvement",
      "Continual Learning",
      "Trajectory Mining",
    ],
  },
  {
    label: "Doctoral Research · Tufts PhD",
    title: "Neurosymbolic AI & Symbol Grounding",
    description:
      "Bridged perception and symbolic reasoning with weak supervision, MCMC and score-matching grounding, generative proxies to prevent reasoning shortcuts, and causal world models.",
    topics: [
      "Symbol Grounding",
      "World Models",
      "Open-World Novelty",
      "Graph Neural Networks",
    ],
  },
];

export const experience: ExperienceItem[] = [
  {
    company: "Google",
    location: "New York City, US",
    position: "Software Engineer & AI Researcher",
    period: "2026 – Present",
    summary:
      "Working on agent evaluations, self-improvement, and continual learning—centering on scalable high-signal evals and learning from large-scale agent execution traces.",
    bullets: [
      "Investigating what makes agent evaluations trustworthy and high-signal, and developing methods to create them at scale.",
      "Leveraging the paper trail agents leave behind at large scale—trajectories, artifacts, and pull requests—to reduce failures and improve operational efficiency.",
    ],
  },
  {
    company: "Skyfall",
    location: "New York City, US (Remote)",
    position: "Research Intern",
    period: "Jun 2025 – Aug 2025",
    summary:
      "World models for LLM-based planning agents combining programmatic dynamics and probabilistic inference.",
    bullets: [
      "Developed hybrid world models integrating foundation models' implicit world knowledge with external and domain-specific data.",
      "Combined RAG, LLM-as-judge, LLM-synthesized code, and probabilistic graphical models for planning with MCTS (MAPs & CASSANDRA).",
    ],
  },
  {
    company: "Agora Labs",
    location: "Rome, Italy (Remote)",
    position: "LLM Engineer",
    period: "Jun 2024 – May 2025",
    summary:
      "Led production NLP/LLM engineering for privacy-preserving medical extraction and text-to-SQL systems.",
    bullets: [
      "Led a team of developers building and deploying a customer-facing text-to-SQL and automated data preprocessing application.",
      "Designed and implemented a medical information extraction pipeline combining NER, entity linking, and local open-source LLMs.",
    ],
  },
  {
    company: "Optechain",
    location: "Athens, Greece",
    position: "Data Science Intern",
    period: "Jun 2021 – Aug 2021",
    summary:
      "End-to-end time-series and computer vision deployment pipelines on AzureML.",
    bullets: [
      "Implemented ML pipelines for data cleaning, training, and deployment of time-series prediction and computer-vision models on AzureML.",
      "Developed full-stack infrastructure for querying deployed models, persisting results, and serving predictions to end users.",
    ],
  },
];

export const education: EducationItem[] = [
  {
    institution: "Tufts University",
    location: "Medford, MA",
    degree: "PhD in Computer Science · MS in Data Science",
    period: "2019 – 2026",
    note: "Thesis work on neurosymbolic symbol grounding, open-world novelty adaptation, and tool-augmented LLM uncertainty.",
  },
  {
    institution: "University of California, Los Angeles (UCLA)",
    location: "Los Angeles, CA",
    degree: "Bachelor of Science in Computational and Systems Biology",
    period: "2015 – 2019",
    note: "Undergraduate research on scaling and branching principles of biological vascular networks.",
  },
];

export const teaching: TeachingItem[] = [
  {
    course: "Generative Models",
    role: "Teaching Assistant",
    term: "Fall 2025",
    institution: "Tufts University",
    topics: "Probabilistic modeling, autoregressive models & Transformers, Diffusion",
  },
  {
    course: "Artificial Intelligence",
    role: "Teaching Assistant",
    term: "Spring 2025",
    institution: "Tufts University",
    topics: "Logic & planning, Bayesian networks, neural networks",
  },
  {
    course: "Learning From Limited Labeled Data",
    role: "Teaching Assistant",
    term: "Fall 2024",
    institution: "Tufts University",
    topics: "Transfer learning, self/semi-supervised learning, few-shot learning",
  },
  {
    course: "Probabilistic Robotics",
    role: "Teaching Assistant",
    term: "Spring 2024",
    institution: "Tufts University",
    topics: "Kalman & particle filters, planning & RL, ROS",
  },
  {
    course: "Reinforcement Learning",
    role: "Teaching Assistant",
    term: "Fall 2023",
    institution: "Tufts University",
    topics: "Tabular methods, policy gradient, actor-critic",
  },
];

export const publications: Publication[] = [
  {
    id: "cassandra-2026",
    title:
      "CASSANDRA: Programmatic and Probabilistic Learning and Inference for Stochastic World Modeling",
    authors:
      "Panagiotis Lymperopoulos, Abhiramon Rajasekharan, Ian Berlot-Attwell, Stéphane Aroca-Ouellette, Kaheer Suleman",
    venue: "arXiv:2601.18620",
    venueShort: "arXiv '26",
    year: 2026,
    category: "Neurosymbolic AI",
    highlight: true,
    url: "https://arxiv.org/abs/2601.18620",
    image: "/publications/default.svg",
    abstract:
      "Factorizes world transition dynamics into deterministic executable code (action, dynamic, and precondition functions refined evolutionarily) and stochastic causal Bayesian networks (DAGs learned via simulated annealing with an LLM structural prior and quantile-regression conditional networks), outperforming baseline world models on MAPs and coffee-shop business simulations.",
    bibtex: `@article{lymperopoulos2026cassandra,
  title={CASSANDRA: Programmatic and Probabilistic Learning and Inference for Stochastic World Modeling},
  author={Lymperopoulos, Panagiotis and Rajasekharan, Abhiramon and Berlot-Attwell, Ian and Aroca-Ouellette, St{\\'e}phane and Suleman, Kaheer},
  journal={arXiv preprint arXiv:2601.18620},
  year={2026}
}`,
  },
  {
    id: "egp-2026",
    title:
      "Towards Overcoming Reasoning Shortcuts in Neurosymbolic Learning via Efficient Generative Proxies",
    authors: "Panagiotis Lymperopoulos, Liping Liu",
    venue: "Transactions on Machine Learning Research (TMLR)",
    venueShort: "TMLR '26",
    year: 2026,
    category: "Neurosymbolic AI",
    highlight: true,
    url: "https://openreview.net/forum?id=Sl2aC9hiaN",
    codeUrl: "https://github.com/tufts-ml/egp-towards-overcoming-reasoning-shortcuts",
    image: "/publications/default.svg",
    abstract:
      "Addresses reasoning shortcuts in weakly supervised neurosymbolic learning without expensive pixel-level reconstruction. Constructs a lightweight offline generative proxy (autoencoder + UMAP + GMM) and optimizes an approximate generative proxy loss alongside weak supervision, significantly lifting grounding accuracy on RSbench, ObjectMath, and MNAdd-Half.",
    bibtex: `@article{lymperopoulos2026egp,
  title={Towards Overcoming Reasoning Shortcuts in Neurosymbolic Learning via Efficient Generative Proxies},
  author={Lymperopoulos, Panagiotis and Liu, Liping},
  journal={Transactions on Machine Learning Research},
  year={2026}
}`,
  },
  {
    id: "maps-2025",
    title: "Mini Amusement Parks (MAPs): A Testbed for Modelling Business Decisions",
    authors:
      "Stéphane Aroca-Ouellette*, Ian Berlot-Attwell*, Panagiotis Lymperopoulos, Abhiramon Rajasekharan, Tongqi Zhu, Herin Kang, Kaheer Suleman, Sam Pasupalak",
    venue: "arXiv:2511.15830",
    venueShort: "arXiv '25",
    year: 2025,
    category: "ML & Agents",
    highlight: false,
    url: "https://arxiv.org/abs/2511.15830",
    image: "/publications/default.svg",
    abstract:
      "Introduces an open-ended amusement-park business simulation testing long-horizon planning, active environment learning, and spatial reasoning under uncertainty. Frontier LLM agents and RL baselines reach at most 8.8% of expert human performance—an 11.4x–15.3x gap.",
    bibtex: `@article{aroca2025maps,
  title={Mini Amusement Parks (MAPs): A Testbed for Modelling Business Decisions},
  author={Aroca-Ouellette, St{\\'e}phane and Berlot-Attwell, Ian and Lymperopoulos, Panagiotis and Rajasekharan, Abhiramon and Zhu, Tongqi and Kang, Herin and Suleman, Kaheer and Pasupalak, Sam},
  journal={arXiv preprint arXiv:2511.15830},
  year={2025}
}`,
  },
  {
    id: "act-to-ground-2025",
    title: "Act-to-Ground: A Framework for Symbol Grounding in Planning Domains",
    authors: "Panagiotis Lymperopoulos, Liping Liu",
    venue:
      "19th International Conference on Neurosymbolic Learning and Reasoning (NeSy 2025), PMLR v284",
    venueShort: "NeSy '25",
    year: 2025,
    category: "Neurosymbolic AI",
    highlight: true,
    url: "https://proceedings.mlr.press/v284/lymperopoulos25a.html",
    image: "/publications/a2g.png",
    abstract:
      "Trains neural symbol grounding models for symbolic planners using weak supervision from environment interaction or demonstrations. Formulates grounding as inference constrained by SAT planning models, introducing an MCMC sampler with randomized projections and a score-matching objective.",
    bibtex: `@inproceedings{lymperopoulos2025acttoground,
  title={Act-to-Ground: A Framework for Symbol Grounding in Planning Domains},
  author={Lymperopoulos, Panagiotis and Liu, Liping},
  booktitle={Proceedings of the 19th International Conference on Neurosymbolic Learning and Reasoning (NeSy)},
  series={PMLR},
  volume={284},
  year={2025}
}`,
  },
  {
    id: "tools-in-the-loop-2025",
    title:
      "Tools in the Loop: Quantifying Uncertainty of LLM Question Answering Systems That Use Tools",
    authors: "Panagiotis Lymperopoulos, Vasanth Sarathy",
    venue:
      "24th International Conference on Autonomous Agents and Multiagent Systems (AAMAS 2025)",
    venueShort: "AAMAS '25",
    year: 2025,
    category: "ML & Agents",
    highlight: true,
    url: "https://arxiv.org/pdf/2505.16113",
    image: "/publications/tools-in-the-loop.png",
    abstract:
      "Models tool-calling LLM question answering as a sequential probabilistic process, combining external tool predictive uncertainty with LLM semantic and sequence entropy. Introduces the Strong Tool Approximation (STA) for practical uncertainty estimation across classifier tools and RAG.",
    bibtex: `@inproceedings{lymperopoulos2025tools,
  title={Tools in the Loop: Quantifying Uncertainty of LLM Question Answering Systems That Use Tools},
  author={Lymperopoulos, Panagiotis and Sarathy, Vasanth},
  booktitle={Proceedings of the 24th International Conference on Autonomous Agents and Multiagent Systems (AAMAS)},
  pages={2645--2647},
  year={2025}
}`,
  },
  {
    id: "oh-now-i-see-2024",
    title:
      "Oh, Now I See What You Want: Learning Agent Models with Internal States from Observations",
    authors: "Panagiotis Lymperopoulos, Matthias Scheutz",
    venue:
      "23rd International Conference on Autonomous Agents and Multiagent Systems (AAMAS 2024)",
    venueShort: "AAMAS '24",
    year: 2024,
    category: "Neurosymbolic AI",
    highlight: false,
    url: "https://aamas.csc.liv.ac.uk/Proceedings/aamas2024/pdfs/p1310.pdf",
    image: "/publications/oh-now-i-see.png",
    abstract:
      "Learns interpretable online models of other agents from action observations alone by clustering environmental states and actively hypothesizing latent internal states (desires, motivations, preferences) whenever behavioral discrepancies arise.",
    bibtex: `@inproceedings{lymperopoulos2024ohnowisee,
  title={Oh, Now I See What You Want: Learning Agent Models with Internal States from Observations},
  author={Lymperopoulos, Panagiotis and Scheutz, Matthias},
  booktitle={Proceedings of the 23rd International Conference on Autonomous Agents and Multiagent Systems (AAMAS)},
  pages={1310--1318},
  year={2024}
}`,
  },
  {
    id: "neurosymbolic-cognitive-arch-2024",
    title:
      "A neurosymbolic cognitive architecture framework for handling novelties in open worlds",
    authors:
      "Shivam Goel*, Panagiotis Lymperopoulos*, Ravenna Thielstrom, Evan Krause, Patrick Feeney, Pierrick Lorang, Sarah Schneider, Yichen Wei, Eric Kildebeck, Stephen Goss, Michael C. Hughes, Liping Liu, Jivko Sinapov, Matthias Scheutz",
    venue: "Artificial Intelligence (AIJ)",
    venueShort: "AIJ '24",
    year: 2024,
    category: "Neurosymbolic AI",
    highlight: false,
    url: "https://www.sciencedirect.com/science/article/am/pii/S000437022400047X",
    image: "/publications/nesy-cogn.png",
    abstract:
      "Unifies symbolic planning, counterfactual reasoning, reinforcement learning, and neural perception in a cognitive architecture capable of detecting, explaining, and adapting to unforeseen open-world environmental novelties.",
    bibtex: `@article{goel2024neurosymbolic,
  title={A neurosymbolic cognitive architecture framework for handling novelties in open worlds},
  author={Goel, Shivam and Lymperopoulos, Panagiotis and Thielstrom, Ravenna and others},
  journal={Artificial Intelligence},
  pages={104111},
  year={2024}
}`,
  },
  {
    id: "novelgym-2024",
    title:
      "NovelGym: A Flexible Ecosystem for Hybrid Planning and Learning Agents Designed for Open Worlds",
    authors:
      "Shivam Goel, Yichen Wei, Panagiotis Lymperopoulos, Klara Chura, Matthias Scheutz, Jivko Sinapov",
    venue: "arXiv:2401.03546",
    venueShort: "arXiv '24",
    year: 2024,
    category: "Neurosymbolic AI",
    highlight: false,
    url: "https://arxiv.org/pdf/2401.03546",
    image: "/publications/novelgym.png",
    abstract:
      "Presents a modular gridworld ecosystem supporting systematic novelty injection (layout, recipes, dynamics, entities) and architecture-agnostic metrics to benchmark planning, RL, and hybrid neurosymbolic agents.",
    bibtex: `@article{goel2024novelgym,
  title={NovelGym: A Flexible Ecosystem for Hybrid Planning and Learning Agents Designed for Open Worlds},
  author={Goel, Shivam and Wei, Yichen and Lymperopoulos, Panagiotis and Chura, Klara and Scheutz, Matthias and Sinapov, Jivko},
  journal={arXiv preprint arXiv:2401.03546},
  year={2024}
}`,
  },
  {
    id: "grape-must-2024",
    title: "Graph Pruning for Enumeration of Minimal Unsatisfiable Subsets",
    authors: "Panagiotis Lymperopoulos, Liping Liu",
    venue: "AISTATS 2024 (PMLR v238)",
    venueShort: "AISTATS '24",
    year: 2024,
    category: "ML & Agents",
    highlight: false,
    url: "https://proceedings.mlr.press/v238/lymperopoulos24a/lymperopoulos24a.pdf",
    image: "/publications/grape-must.png",
    abstract:
      "Introduces GRAPE-MUST, an unsupervised Graph Neural Network pruning algorithm for CNF boolean formulas that preserves unsatisfiability while shrinking search spaces, achieving over two orders of magnitude speedups on hard MUS enumeration.",
    bibtex: `@inproceedings{lymperopoulos2024grapemust,
  title={Graph Pruning for Enumeration of Minimal Unsatisfiable Subsets},
  author={Lymperopoulos, Panagiotis and Liu, Liping},
  booktitle={Proceedings of the 27th International Conference on Artificial Intelligence and Statistics (AISTATS)},
  series={PMLR},
  volume={238},
  pages={2647--2655},
  year={2024}
}`,
  },
  {
    id: "novelcraft-2023",
    title: "NovelCraft: A Dataset for Novelty Detection and Discovery in Open Worlds",
    authors:
      "Patrick Feeney*, Sarah Schneider*, Panagiotis Lymperopoulos, Liping Liu, Matthias Scheutz, Michael C. Hughes",
    venue: "Transactions on Machine Learning Research (TMLR)",
    venueShort: "TMLR '23",
    year: 2023,
    category: "ML & Agents",
    highlight: false,
    url: "https://arxiv.org/pdf/2206.11736",
    image: "/publications/novelcraft.png",
    abstract:
      "A multimodal episodic dataset of egocentric imagery and symbolic states recorded in Minecraft to evaluate visual/multimodal novelty detection and generalized category discovery under realistic class imbalance.",
    bibtex: `@article{feeney2023novelcraft,
  title={NovelCraft: A Dataset for Novelty Detection and Discovery in Open Worlds},
  author={Feeney, Patrick and Schneider, Sarah and Lymperopoulos, Panagiotis and Liu, Liping and Scheutz, Matthias and Hughes, Michael C.},
  journal={Transactions on Machine Learning Research},
  year={2023}
}`,
  },
  {
    id: "masked-anomaly-detection-2022",
    title:
      "Exploiting Variable Correlation with Masked Modeling for Anomaly Detection in Time Series",
    authors: "Panagiotis Lymperopoulos, Yukun Li, Liping Liu",
    venue: "NeurIPS 2022 Workshop on Robustness in Sequence Modeling",
    venueShort: "NeurIPS W '22",
    year: 2022,
    category: "ML & Agents",
    highlight: false,
    url: "https://openreview.net/pdf?id=TCJuzs585W",
    image: "/publications/anom-detect.png",
    abstract:
      "Extends BERT-style masked modeling to multivariate time series, capturing both temporal structure and intra-timestep cross-variable correlations to accurately detect and localize anomalies.",
    bibtex: `@inproceedings{lymperopoulos2022masked,
  title={Exploiting Variable Correlation with Masked Modeling for Anomaly Detection in Time Series},
  author={Lymperopoulos, Panagiotis and Li, Yukun and Liu, Liping},
  booktitle={NeurIPS Workshop on Robustness in Sequence Modeling},
  year={2022}
}`,
  },
  {
    id: "branching-networks-2021",
    title:
      "Branching principles of animal and plant networks identified by combining extensive data, machine learning and modelling",
    authors:
      "Alexander B. Brummer, Panagiotis Lymperopoulos, Jocelyn Shen, Elif Tekin, Lisa P. Bentley, Vanessa Buzzard, Andrew Gray, Imma Oliveras, Brian J. Enquist, Van M. Savage",
    venue: "Journal of the Royal Society Interface",
    venueShort: "J. R. Soc. '21",
    year: 2021,
    category: "ML for Science",
    highlight: false,
    url: "https://royalsocietypublishing.org/doi/pdf/10.1098/rsif.2020.0624?download=true",
    image: "/publications/scaling.png",
    abstract:
      "Combines machine learning and biophysical scaling theory across extensive vascular and plant branching datasets to identify universal structural principles and generative network models.",
    bibtex: `@article{brummer2021branching,
  title={Branching principles of animal and plant networks identified by combining extensive data, machine learning and modelling},
  author={Brummer, Alexander B. and Lymperopoulos, Panagiotis and Shen, Jocelyn and others},
  journal={Journal of the Royal Society Interface},
  volume={18},
  number={174},
  pages={20200624},
  year={2021}
}`,
  },
  {
    id: "open-world-monopoly-2021",
    title:
      "Integrating Planning, Execution and Monitoring in the presence of Open World Novelties: Case Study of an Open World Monopoly Solver",
    authors:
      "Sriram Gopalakrishnan*, Utkarsh Soni*, Tung Thai, Panagiotis Lymperopoulos, Matthias Scheutz, Subbarao Kambhampati",
    venue: "CoRR / arXiv:2107.04303",
    venueShort: "arXiv '21",
    year: 2021,
    category: "Neurosymbolic AI",
    highlight: false,
    url: "https://arxiv.org/pdf/2107.04303.pdf",
    image: "/publications/monopoly.png",
    abstract:
      "Demonstrates an online adaptive policy and execution-monitoring architecture in adversarial Monopoly, dynamically detecting and adjusting to mid-game rule novelties under the DARPA SAIL-ON evaluation.",
    bibtex: `@article{gopalakrishnan2021monopoly,
  title={Integrating Planning, Execution and Monitoring in the presence of Open World Novelties: Case Study of an Open World Monopoly Solver},
  author={Gopalakrishnan, Sriram and Soni, Utkarsh and Thai, Tung and Lymperopoulos, Panagiotis and Scheutz, Matthias and Kambhampati, Subbarao},
  journal={arXiv preprint arXiv:2107.04303},
  year={2021}
}`,
  },
  {
    id: "covid-hospital-forecast-2021",
    title:
      "Forecasting COVID-19 Counts At A Single Hospital: A Hierarchical Bayesian Approach",
    authors:
      "Alexandra Hope Lee, Panagiotis Lymperopoulos, Joshua T. Cohen, John B. Wong, Michael C. Hughes",
    venue: "ICLR 2021 Workshop on ML for Preventing and Combating Pandemics",
    venueShort: "ICLR W '21",
    year: 2021,
    category: "ML for Science",
    highlight: false,
    url: "https://arxiv.org/pdf/2104.09327",
    image: "/publications/hospital-forecast.png",
    abstract:
      "Develops hierarchical Bayesian generalized-Poisson state-space models sharing regional statistical strength to deliver calibrated daily hospital admission and ICU count forecasts.",
    bibtex: `@inproceedings{lee2021forecasting,
  title={Forecasting COVID-19 Counts At A Single Hospital: A Hierarchical Bayesian Approach},
  author={Lee, Alexandra Hope and Lymperopoulos, Panagiotis and Cohen, Joshua T. and Wong, John B. and Hughes, Michael C.},
  booktitle={ICLR Workshop on Machine Learning for Preventing and Combating Pandemics},
  year={2021}
}`,
  },
  {
    id: "cervical-img-restoration-2021",
    title:
      "Deep-learning-based image restoration of depth-resolved, label-free, two-photon images for the quantitative morphological and functional characterization of human cervical tissues",
    authors:
      "C. M. Polleys, Panagiotis Lymperopoulos, H.-T. Thieu, E. Genega, Liping Liu, I. Georgakoudi",
    venue: "SPIE BIOS · Biomolecules, Cells, and Tissues XIX",
    venueShort: "SPIE '21",
    year: 2021,
    category: "ML for Science",
    highlight: false,
    url: "https://www.spiedigitallibrary.org/conference-proceedings-of-spie/11647/2578650/Deep-learning-based-image-restoration-of-depth-resolved-label-free/10.1117/12.2578650.short",
    image: "/publications/denoising.png",
    abstract:
      "Trains a deep convolutional autoencoder to denoise low-SNR single-frame two-photon microscopy imagery, enabling quantitative morphological and metabolic NADH/FAD analysis of cervical tissue.",
    bibtex: `@inproceedings{polleys2021restoration,
  title={Deep-learning-based image restoration of depth-resolved, label-free, two-photon images for the quantitative morphological and functional characterization of human cervical tissues},
  author={Polleys, C. M. and Lymperopoulos, Panagiotis and Thieu, H.-T. and Genega, E. and Liu, Liping and Georgakoudi, I.},
  booktitle={SPIE BIOS},
  volume={11647},
  year={2021}
}`,
  },
  {
    id: "covid-wikification-2020",
    title: "Concept wikification for COVID-19",
    authors: "Panagiotis Lymperopoulos, Haoling Qiu, Bonan Min",
    venue: "EMNLP 2020 Workshop on NLP for COVID-19 (Part 2)",
    venueShort: "EMNLP W '20",
    year: 2020,
    category: "ML & Agents",
    highlight: false,
    url: "https://aclanthology.org/2020.nlpcovid19-2.29.pdf",
    image: "/publications/wikification.png",
    abstract:
      "Curates a 108k-sentence COVID-19 concept linking dataset from Wikipedia and builds a hybrid majority-class and BioBERT/SciBERT neural wikifier to standardize biomedical terminology.",
    bibtex: `@inproceedings{lymperopoulos2020wikification,
  title={Concept wikification for COVID-19},
  author={Lymperopoulos, Panagiotis and Qiu, Haoling and Min, Bonan},
  booktitle={Proceedings of the 1st Workshop on NLP for COVID-19 (Part 2) at EMNLP},
  year={2020}
}`,
  },
];

export const demoPrompts: string[] = [
  "What do you work on at Google?",
  "How does CASSANDRA learn stochastic world models?",
  "Compare Act-to-Ground and Efficient Generative Proxies",
];
