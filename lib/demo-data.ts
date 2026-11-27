import {
  CodeMappingResponse,
  LanguageMode,
  RelatedWorkDraft,
  SavedPaper,
} from "./schemas";

export const DEMO_PAPER_ID = "demo-umtf-cyber-2026";
export const DEMO_REPO_URL = "https://github.com/paper2hero-demo/umtf-cyber-ids";

export const DEMO_CODE_MAPPINGS: Record<LanguageMode, CodeMappingResponse> = {
  bn: {
    repoSummary:
      "এই ডেমো রিপোজিটরিতে নেটওয়ার্ক ফ্লো, সিস্টেম লগ এবং হোস্ট মেট্রিক্সকে একত্রিত করার জন্য Evidential Temporal Fusion নেটওয়ার্ক তৈরি করা হয়েছে। নিচে পেপারের মূল সমীকরণগুলো সরাসরি PyTorch কোডের সাথে ম্যাপ করা হলো।",
    mappings: [
      {
        id: "map-1",
        paperConcept: "অনিশ্চয়তা-সচেতন ইভিডেনশিয়াল গেট (Uncertainty-Aware Evidential Gate)",
        equationOrFormula:
          "u_m = K / sum(alpha_m),  w_m = softmax((1 - u_m) * score_m)",
        filePath: "models/umtf_net.py",
        symbolName: "EvidentialModalityGate.forward",
        lineHint: "Lines 42–68",
        codeSnippet: `class EvidentialModalityGate(nn.Module):
    def forward(self, alpha_list, feat_list):
        # alpha_m = softplus(evidence) + 1  (Dirichlet concentration)
        uncertainties = [self.num_classes / a.sum(dim=-1, keepdim=True) for a in alpha_list]
        reliability = [1.0 - u for u in uncertainties]
        weights = torch.softmax(torch.cat(reliability, dim=-1) / self.tau, dim=-1)
        fused = sum(weights[:, i:i+1] * feat_list[i] for i in range(len(feat_list)))
        return fused, torch.cat(uncertainties, dim=-1)`,
        explanation:
          "প্রতিটি মডালিটি (যেমন নেটওয়ার্ক প্যাকেট বা লগ) থেকে Dirichlet parameter `alpha` বের করে অনিশ্চয়তা `u_m` মাপা হয়। যে সেন্সর বা ডেটা সোর্সে নয়েজ বেশি, তার uncertainty বেশি হওয়ায় `1 - u_m` কমে যায় এবং fusion-এ সেটির গুরুত্ব কমিয়ে দেওয়া হয়।",
      },
      {
        id: "map-2",
        paperConcept: "ক্রস-মডাল টেম্পোরাল অ্যাটেনশন (Cross-Modal Temporal Attention)",
        equationOrFormula:
          "Z_t = MultiHeadAttn(Q=H_flow, K=H_log, V=H_log) + H_flow",
        filePath: "models/temporal_fusion.py",
        symbolName: "CrossModalTemporalBlock.forward",
        lineHint: "Lines 85–112",
        codeSnippet: `class CrossModalTemporalBlock(nn.Module):
    def forward(self, h_flow, h_log, causal_mask=None):
        attn_out, attn_weights = self.mha(
            query=h_flow, key=h_log, value=h_log, attn_mask=causal_mask
        )
        out = self.norm1(h_flow + self.dropout(attn_out))
        return self.norm2(out + self.ffn(out)), attn_weights`,
        explanation:
          "এখানে নেটওয়ার্ক ট্রাফিক (`h_flow`) প্রশ্ন করে (Query) এবং সিস্টেম লগ (`h_log`) থেকে প্রাসঙ্গিক সময়ের ঘটনা খুঁজে আনে (Key/Value)। `causal_mask` নিশ্চিত করে যে মডেল ভবিষ্যতের ডেটা দেখে চিটিং করতে না পারে।",
      },
      {
        id: "map-3",
        paperConcept: "ইভিডেনশিয়াল KL-ডাইভারজেন্স লস (Evidential Calibration Loss)",
        equationOrFormula:
          "L_total = L_nll(alpha) + lambda_t * KL(Dir(alpha_tilde) || Dir(1))",
        filePath: "losses/evidential_loss.py",
        symbolName: "EvidentialCyberLoss.forward",
        lineHint: "Lines 19–41",
        codeSnippet: `class EvidentialCyberLoss(nn.Module):
    def forward(self, alpha, target_onehot, epoch):
        S = alpha.sum(dim=-1, keepdim=True)
        nll = torch.sum(target_onehot * (torch.digamma(S) - torch.digamma(alpha)), dim=-1)
        alpha_tilde = target_onehot + (1.0 - target_onehot) * alpha
        kl_reg = dirichlet_kl_divergence(alpha_tilde)
        anneal = min(1.0, epoch / self.annealing_epochs)
        return (nll + anneal * kl_reg).mean()`,
        explanation:
          "মডেল যেন ভুল উত্তর দিয়েও অতিরিক্ত আত্মবিশ্বাসী (overconfident) না হয়, সেজন্য `kl_reg` ভুল ক্লাসের অপ্রয়োজনীয় evidence কমিয়ে দেয়। `anneal` ধাপে ধাপে প্রশিক্ষণের সাথে পেনাল্টি বাড়ায়।",
      },
    ],
  },
  en: {
    repoSummary:
      "This reference repository implements the Evidential Temporal Fusion architecture combining network flows, system logs, and host telemetry. Key equations from Section 3 are mapped directly to PyTorch modules below.",
    mappings: [
      {
        id: "map-1",
        paperConcept: "Uncertainty-Aware Evidential Gate",
        equationOrFormula:
          "u_m = K / sum(alpha_m),  w_m = softmax((1 - u_m) * score_m)",
        filePath: "models/umtf_net.py",
        symbolName: "EvidentialModalityGate.forward",
        lineHint: "Lines 42–68",
        codeSnippet: `class EvidentialModalityGate(nn.Module):
    def forward(self, alpha_list, feat_list):
        # alpha_m = softplus(evidence) + 1  (Dirichlet concentration)
        uncertainties = [self.num_classes / a.sum(dim=-1, keepdim=True) for a in alpha_list]
        reliability = [1.0 - u for u in uncertainties]
        weights = torch.softmax(torch.cat(reliability, dim=-1) / self.tau, dim=-1)
        fused = sum(weights[:, i:i+1] * feat_list[i] for i in range(len(feat_list)))
        return fused, torch.cat(uncertainties, dim=-1)`,
        explanation:
          "Computes epistemic uncertainty u_m directly from Dirichlet concentration parameters alpha_m for each modality and down-weights noisy or missing modalities during fusion via softmax reliability gating.",
      },
      {
        id: "map-2",
        paperConcept: "Cross-Modal Temporal Attention",
        equationOrFormula:
          "Z_t = MultiHeadAttn(Q=H_flow, K=H_log, V=H_log) + H_flow",
        filePath: "models/temporal_fusion.py",
        symbolName: "CrossModalTemporalBlock.forward",
        lineHint: "Lines 85–112",
        codeSnippet: `class CrossModalTemporalBlock(nn.Module):
    def forward(self, h_flow, h_log, causal_mask=None):
        attn_out, attn_weights = self.mha(
            query=h_flow, key=h_log, value=h_log, attn_mask=causal_mask
        )
        out = self.norm1(h_flow + self.dropout(attn_out))
        return self.norm2(out + self.ffn(out)), attn_weights`,
        explanation:
          "Aligns asynchronous network flow embeddings with host log representations across time steps while enforcing a causal attention mask to prevent look-ahead leakage in streaming intrusion detection.",
      },
      {
        id: "map-3",
        paperConcept: "Evidential Calibration Loss",
        equationOrFormula:
          "L_total = L_nll(alpha) + lambda_t * KL(Dir(alpha_tilde) || Dir(1))",
        filePath: "losses/evidential_loss.py",
        symbolName: "EvidentialCyberLoss.forward",
        lineHint: "Lines 19–41",
        codeSnippet: `class EvidentialCyberLoss(nn.Module):
    def forward(self, alpha, target_onehot, epoch):
        S = alpha.sum(dim=-1, keepdim=True)
        nll = torch.sum(target_onehot * (torch.digamma(S) - torch.digamma(alpha)), dim=-1)
        alpha_tilde = target_onehot + (1.0 - target_onehot) * alpha
        kl_reg = dirichlet_kl_divergence(alpha_tilde)
        anneal = min(1.0, epoch / self.annealing_epochs)
        return (nll + anneal * kl_reg).mean()`,
        explanation:
          "Optimizes expected Dirichlet log-likelihood while annealing a KL regularizer on non-target evidence so zero-day or ambiguous attacks retain high uncertainty instead of overconfident misclassification.",
      },
    ],
  },
};

export const DEMO_PAPER: SavedPaper = {
  id: DEMO_PAPER_ID,
  fileName: "UMTF_CyberAttack_Detection_Demo.pdf",
  analyzedAt: "2026-11-27T05:00:00.000Z",
  isDemo: true,
  pdfUrl: "/demo-paper.pdf",
  arxivId: "2501.00001",
  doi: "10.1109/TIFS.2025.0000001",
  bibtex: `@article{rahman2025uncertainty,
  title={Uncertainty-Aware Multimodal Temporal Fusion for Cyber-Attack Detection},
  author={R. Rahman and T. Islam and M. Chowdhury and S. Tanaka},
  journal={IEEE Transactions on Information Forensics \\& Security},
  year={2025},
  doi={10.1109/TIFS.2025.0000001}
}`,
  providerUsed: "demo",
  modelUsed: "Paper2Hero Sample Preset",
  pageCount: 2,
  extractedCharCount: 5420,
  mastered: false,
  codeMappings: {
    repoUrl: DEMO_REPO_URL,
    language: "bn",
    data: DEMO_CODE_MAPPINGS.bn,
  },
  analysis: {
    metadata: {
      title:
        "Uncertainty-Aware Multimodal Temporal Fusion for Cyber-Attack Detection",
      authors: "R. Rahman, T. Islam, M. Chowdhury, S. Tanaka",
      year: "2025",
      venue: "IEEE Transactions on Information Forensics & Security (Demo Paper)",
    },
    bn: {
      pass1: {
        tldr: "এই পেপারটি সাইবার অ্যাটাক শনাক্ত করতে নেটওয়ার্ক ট্রাফিক, সিস্টেম লগ এবং হোস্ট মেট্রিক্সকে একসাথে (multimodal) বিশ্লেষণ করে। সাধারণ ডিপ লার্নিং মডেল ডেটা অসম্পূর্ণ থাকলে ভুল সিদ্ধান্তেও অতিরিক্ত আত্মবিশ্বাস দেখায়—তাই লেখকরা Evidential Uncertainty ব্যবহার করে কোন মডালিটি কতটা নির্ভরযোগ্য তা মেপে সময়-ভিত্তিক ফিউশন করেছেন।",
        problemStatement:
          "বাস্তব নেটওয়ার্ক পরিবেশে প্রায়ই কিছু লগ হারিয়ে যায়, সেন্সরে নয়েজ থাকে, বা অজানা (Zero-day) আক্রমণ ঘটে। প্রচলিত মডেলগুলো এই অসম্পূর্ণ বা নয়েজি ডেটাকে অন্ধভাবে বিশ্বাস করে মিথ্যা অ্যালার্ম (False Positive) বাড়িয়ে দেয় অথবা জটিল আক্রমণ ধরতে ব্যর্থ হয়।",
        keyContributions: [
          "প্রতিটি ডেটা উৎসের (Flow, Log, Telemetry) নির্ভরযোগ্যতা মাপার জন্য Evidential Dirichlet Uncertainty গেট প্রস্তাব করা।",
          "অসময়ে আসা (asynchronous) লগ ও নেটওয়ার্ক প্যাকেটকে সময়ের ধারায় মেলাতে Causal Cross-Modal Temporal Fusion ব্লক ডিজাইন করা।",
          "অজানা (Zero-day) আক্রমণের ক্ষেত্রে মডেল যেন অন্ধ অনুমান না করে 'আমি নিশ্চিত নই' বলতে পারে—এমন ক্যালিব্রেটেড সতর্কতা ব্যবস্থা।",
        ],
        relevanceVerdict: "Keep",
        relevanceReason:
          "আপনি যদি Multimodal Fusion, Cybersecurity IDS, বা Uncertainty Estimation নিয়ে কাজ করেন, তবে এর Evidential Gate ও Temporal Attention ডিজাইন সরাসরি থিসিস বা বেসলাইন হিসেবে দারুণ কাজে লাগবে।",
      },
      pass2: {
        methodologyOverview:
          "প্রথমে তিনটি আলাদা এনকোডার নেটওয়ার্ক ফ্লো, টেক্সট লগ এবং CPU/মেমোরি মেট্রিক্স থেকে ফিচার বের করে। এরপর প্রতিটি মডালিটি নিজস্ব Dirichlet evidence থেকে অনিশ্চয়তা (uncertainty) হিসাব করে। যে মডালিটি বেশি পরিষ্কার ও নিশ্চিত, Causal Temporal Attention ফিউশনের সময় সেটি বেশি গুরুত্ব পায়, আর অস্পষ্ট হলে আউটপুটে উচ্চ অনিশ্চয়তা সতর্কবার্তা দেয়।",
        pipelineSteps: [
          {
            stage: "Input",
            title: "মাল্টিমোডাল ডেটা সংগ্রহ ও উইন্ডোয়িং",
            explanation:
              "একই সময়ের স্লাইডিং উইন্ডো (sliding window) থেকে তিনটি ডেটা নেওয়া হয়: নেটওয়ার্ক ফ্লো স্ট্যাটিস্টিকস, সিস্টেম লগ টেমপ্লেট, এবং হোস্ট রিসোর্স মেট্রিক্স।",
            analogy:
              "একজন ডাক্তার যেমন রোগীর জ্বর (থার্মোমিটার), রক্ত পরীক্ষা (ল্যাব রিপোর্ট) এবং রোগীর কথা (উপসর্গ)—এই তিন ধরনের তথ্য একই সময়ের মধ্যে মিলিয়ে দেখেন।",
          },
          {
            stage: "Processing",
            title: "ইভিডেনশিয়াল গেটিং ও টেম্পোরাল ফিউশন",
            explanation:
              "প্রতিটি মডালিটি থেকে ফিচার ও অনিশ্চয়তা স্কোর (u_m = K / sum(alpha_m)) বের করা হয়। কম অনিশ্চয়তার মডালিটিকে বেশি ওজন দিয়ে Causal Cross-Modal Attention-এর মাধ্যমে সময়ের ধারায় যুক্ত করা হয়।",
            analogy:
              "ধরুন রাতে রাস্তায় গাড়ি চালাচ্ছেন: কুয়াশায় ক্যামেরা ঝাপসা হয়ে গেলে (উচ্চ অনিশ্চয়তা), চালক ক্যামেরার চেয়ে রাডার বা লাইটের সংকেতে বেশি ভরসা করেন।",
          },
          {
            stage: "Output",
            title: "অ্যাটাক ক্লাসিফিকেশন + আত্মবিশ্বাস স্কোর",
            explanation:
              "মডেল শুধু 'কোন আক্রমণ হয়েছে' তা-ই বলে না, বরং ফলাফলের সাথে একটি Uncertainty স্কোর দেয়—যাতে সন্দেহজনক Zero-day কেসগুলো সিকিউরিটি অ্যানালিস্টের কাছে পাঠানো যায়।",
            analogy:
              "পরীক্ষায় না জেনে ভুল উত্তর দাগানোর বদলে 'এই প্রশ্নটি রিভিউ করা দরকার' বলে চিহ্নিত করে দেওয়া।",
          },
        ],
        datasetAndMetrics: {
          datasets: ["UNSW-NB15", "CIC-IDS2017", "SWaT Cyber-Physical"],
          metrics: ["Macro-F1", "AUROC (Zero-Day)", "ECE (Calibration Error)", "False Positive Rate"],
          setupSummary:
            "মডেলটি PyTorch-এ ৫-সেকেন্ড স্লাইডিং উইন্ডোতে প্রশিক্ষিত এবং ১০%–৩০% মডালিটি ড্রপআউট (missing log) অবস্থায় পরীক্ষা করা হয়েছে।",
        },
        keyResults: [
          "UNSW-NB15 ও CIC-IDS2017-এ যথাক্রমে ৯৭.৪% ও ৯৮.৬% Macro-F1 অর্জন, যা Transformer বেসলাইনের চেয়ে +৩.১% বেশি।",
          "৩০% সিস্টেম লগ হারিয়ে যাওয়ার পরও F1 স্কোর মাত্র ১.৮% কমেছে (যেখানে সাধারণ ফিউশনে ৮.৪% কমে যায়)।",
          "Expected Calibration Error (ECE) ৪২% কমেছে এবং Zero-day আক্রমণ শনাক্তকরণে AUROC ০.৯৪।",
        ],
        glossary: [
          {
            term: "মাল্টিমোডাল ফিউশন (Multimodal Fusion)",
            englishTerm: "Multimodal Fusion",
            simpleExplanation:
              "একাধিক ভিন্ন ধরনের ডেটা (যেমন নেটওয়ার্ক ট্রাফিক + টেক্সট লগ) একসাথে মিশিয়ে একটি শক্তিশালী সিদ্ধান্ত নেওয়া।",
            analogy: "ক্রিকেটে আম্পায়ার যেমন ভিডিও রিপ্লে আর স্নিকোমিটারের শব্দ একসাথে দেখে আউট নিশ্চিত করেন।",
          },
          {
            term: "এপিস্টেমিক অনিশ্চয়তা (Epistemic Uncertainty)",
            englishTerm: "Epistemic Uncertainty",
            simpleExplanation:
              "মডেলের নিজের জ্ঞানের ঘাটতি—অর্থাৎ মডেল যখন এমন নতুন কোনো আক্রমণ দেখে যা আগে কখনো শেখেনি।",
            analogy: "প্রথমবার কোনো অচেনা শহরের রাস্তায় গেলে ম্যাপ ছাড়া আপনি যেমন দ্বিধায় পড়েন।",
          },
          {
            term: "ইভিডেনশিয়াল ডিপ লার্নিং (Evidential Deep Learning)",
            englishTerm: "Evidential Deep Learning",
            simpleExplanation:
              "সাধারণ Softmax-এর বদলে Dirichlet distribution ব্যবহার করে মডেল কতটুকু প্রমাণ (evidence) পেল তা সরাসরি মাপা।",
            analogy: "শুধু 'হ্যাঁ/না' বলার বদলে '১০ জন সাক্ষীর মধ্যে ৮ জনই এটি সমর্থন করছে' বলা।",
          },
          {
            term: "কজাল টেম্পোরাল অ্যাটেনশন (Causal Temporal Attention)",
            englishTerm: "Causal Temporal Attention",
            simpleExplanation:
              "শুধুমাত্র অতীত ও বর্তমান সময়ের ঘটনা দেখে গুরুত্বপূর্ণ মুহূর্তগুলো খুঁজে বের করা, ভবিষ্যতের ডেটা না দেখে।",
            analogy: "লাইভ ম্যাচ চলাকালীন আগের ওভারগুলোর খেলা বিশ্লেষণ করে পরের বল অনুমান করা।",
          },
          {
            term: "ক্যালিব্রেশন এরর (ECE)",
            englishTerm: "Expected Calibration Error",
            simpleExplanation:
              "মডেল যখন বলে সে ৯০% নিশ্চিত, তখন আসলেই ৯০% ক্ষেত্রে সঠিক হচ্ছে কি না তা মাপার সূচক।",
            analogy: "আবহাওয়াবিদ যদি বলেন ৮০% বৃষ্টির সম্ভাবনা, তবে ১০ দিনের মধ্যে ৮ দিন আসলেই বৃষ্টি হওয়া।",
          },
        ],
      },
      pass3: {
        authorLimitations: [
          "একটি একক উইন্ডোর ভেতরে ইভিডেনশিয়াল প্যারামিটার ক্যালকুলেশন রিয়েল-টাইম এজ ডিভাইসে (IoT রাউটার) মেমোরি ও ল্যাটেন্সি কিছুটা বাড়িয়ে দেয়।",
          "খুব দীর্ঘমেয়াদি (কয়েক দিন বা সপ্তাহ ধরে চলা APT) আক্রমণ ধরার জন্য ৫-সেকেন্ডের উইন্ডো যথেষ্ট নয়।",
          "ডিরিকলেট ক্যালিব্রেশনের জন্য হাইপারপ্যারামিটার (annealing epochs ও temperature tau) ডেটাসেট ভেদে টিউন করতে হয়।",
        ],
        devilsAdvocateQuestions: [
          {
            question: "যদি আক্রমণকারী ইচ্ছাকৃতভাবে একটি মডালিটিতে স্বাভাবিক (clean) কিন্তু ভুয়া ডেটা পাঠায়?",
            whyItMatters:
              "তখন ভুয়া পরিষ্কার ডেটার uncertainty কম দেখাবে এবং ইভিডেনশিয়াল গেট ভুল মডালিটিকে বেশি বিশ্বাস করতে পারে (Adversarial Vulnerability)।",
          },
          {
            question: "লগ এবং নেটওয়ার্ক ফ্লোর ঘড়ির সময় (clock skew) যদি ২-৩ সেকেন্ড অমিল থাকে, তাহলে Cross-Modal Attention কীভাবে কাজ করবে?",
            whyItMatters:
              "বাস্তব ডিস্ট্রিবিউটেড সার্ভারে NTP সিঙ্ক সামান্য সরে গেলেই ফিক্সড উইন্ডো অ্যালাইনমেন্ট ভেঙে যেতে পারে।",
          },
          {
            question: "৯৮.৬% F1 কি খুব ইমব্যালান্সড বাস্তব এন্টারপ্রাইজ ট্রাফিকেও (যেখানে ০.০১% অ্যাটাক) বজায় থাকবে?",
            whyItMatters:
              "CIC-IDS2017 এর তুলনায় বাস্তব প্রোডাকশন ট্রাফিকে নয়েজ ও নরমাল ট্রাফিকের বৈচিত্র্য অনেক বেশি।",
          },
        ],
        researchGaps: [
          {
            title: "অ্যাডভার্সারিয়াল মডালিটি পয়জনিং প্রতিরোধী গেটিং",
            description:
              "বর্তমান গেট শুধু কম অনিশ্চয়তাকে পুরস্কৃত করে, কিন্তু মডালিটিগুলোর মাঝে দ্বন্দ্ব (cross-modal conflict) মাপে না।",
            concreteNextStep:
              "Dempster-Shafer conflict mass যুক্ত করে ভুয়া বা পয়জনড মডালিটিকে স্বয়ংক্রিয়ভাবে বাদ দেওয়ার ফর্মুলা যোগ করা।",
          },
          {
            title: "হায়ারার্কিক্যাল মাল্টি-স্কেল মেমোরি (APT Detection)",
            description:
              "৫-সেকেন্ডের উইন্ডো দ্রুত আক্রমণ ধরলেও ধীরগতির Multi-stage APT আক্রমণ মিস করে।",
            concreteNextStep:
              "State-Space Model (Mamba) বা হায়ারার্কিক্যাল সামারি টোকেন যুক্ত করে মিনিট থেকে ঘণ্টার কনটেক্সট ধরে রাখা।",
          },
          {
            title: "নলেজ ডিস্টিলেশন দিয়ে এজ ডিভাইসে ডিপ্লয়মেন্ট",
            description:
              "মাল্টিমোডাল ট্রান্সফরমার মডেলটি IoT গেটওয়ে বা রাউটারে সরাসরি চালানোর জন্য ভারী।",
            concreteNextStep:
              "Teacher-Student ডিস্টিলেশন ব্যবহার করে হালকা ১-ডি সিএনএন (1D-CNN) স্টুডেন্ট মডেলে uncertainty ক্যালিব্রেশন স্থানান্তর করা।",
          },
        ],
      },
      fourQuestions: {
        exactProblem:
          "অসম্পূর্ণ বা নয়েজি মাল্টিমোডাল সাইবার-টেলিমেট্রি ডেটা থেকে উচ্চ-নির্ভুলতা ও অনিশ্চয়তা-সচেতনভাবে সাইবার আক্রমণ শনাক্ত করা।",
        whyPreviousFailed:
          "আগের ফিউশন মডেলগুলো Softmax ব্যবহার করায় ডেটা মিসিং বা Zero-day আক্রমণেও অতিরিক্ত আত্মবিশ্বাসের সাথে ভুল অ্যালার্ম দিত এবং অসময়ের লগ-ফ্লো মেলাতে পারত না।",
        secretSauce:
          "Evidential Dirichlet Uncertainty গেট (যা নয়েজি মডালিটির ওজন কমায়) এবং Causal Cross-Modal Temporal Attention-এর সমন্বয়।",
        limitsAndFailure:
          "দীর্ঘমেয়াদি (APT) আক্রমণে ছোট উইন্ডো কাজ করে না, এজ ডিভাইসে ল্যাটেন্সি বেশি, এবং অ্যাডভার্সারিয়াল মডালিটি কনফ্লিক্ট পরীক্ষিত নয়।",
      },
      matrixRow: {
        paperTitleAndYear: "UMTF Cyber-Attack Detection (2025)",
        modalitiesOrInputs: "নেটওয়ার্ক ফ্লো + সিস্টেম লগ + হোস্ট মেট্রিক্স",
        methodologyOrFusion: "Evidential Dirichlet Gate + Causal Cross-Modal Temporal Attention",
        dataset: "UNSW-NB15, CIC-IDS2017, SWaT",
        keyResults: "৯৭.৪%–৯৮.৬% Macro-F1; ECE ৪২% হ্রাস; Zero-day AUROC ০.৯৪",
        limitations: "৫-সেকেন্ড উইন্ডো (APT-তে দুর্বল), এজ ল্যাটেন্সি, কনফ্লিক্ট-পয়জনিং টেস্ট নেই",
      },
    },
    en: {
      pass1: {
        tldr: "This paper introduces an Uncertainty-Aware Multimodal Temporal Fusion (UMTF) network that jointly models network flows, system logs, and host metrics for cyber-attack detection. By quantifying per-modality epistemic uncertainty via Evidential Deep Learning, it suppresses corrupted modalities during fusion and flags unfamiliar zero-day traffic instead of issuing overconfident predictions.",
        problemStatement:
          "Real-world security telemetry frequently suffers from dropped logs, sensor noise, asynchronous timestamps, and unseen zero-day exploits. Conventional softmax-based multimodal classifiers silently trust noisy streams and produce high false-positive rates or overconfident misclassifications.",
        keyContributions: [
          "Evidential Dirichlet Modality Gate that dynamically weights each telemetry stream inversely to its epistemic uncertainty.",
          "Causal Cross-Modal Temporal Attention block aligning asynchronous network flows and host logs without future leakage.",
          "Calibrated uncertainty scoring via annealed KL regularization for reliable zero-day attack deferral.",
        ],
        relevanceVerdict: "Keep",
        relevanceReason:
          "Highly relevant benchmark architecture if your work involves multimodal fusion, intrusion detection (IDS), or calibrated uncertainty under missing modalities.",
      },
      pass2: {
        methodologyOverview:
          "Three modality-specific encoders first embed sliding windows of network flows, log templates, and host metrics. Each branch outputs Dirichlet concentration parameters (alpha) from which epistemic uncertainty is computed; reliable modalities receive higher fusion weights before passing through Causal Cross-Modal Temporal Attention for final classification and uncertainty reporting.",
        pipelineSteps: [
          {
            stage: "Input",
            title: "Synchronized Multimodal Telemetry Windows",
            explanation:
              "Extracts 5-second sliding windows across packet flow statistics, parsed syslog event sequences, and host CPU/memory time series.",
            analogy:
              "Like a physician simultaneously reviewing a patient's vital signs monitor, blood panel, and clinical notes from the same five-minute window.",
          },
          {
            stage: "Processing",
            title: "Evidential Gating & Causal Temporal Fusion",
            explanation:
              "Computes u_m = K / sum(alpha_m) per modality, down-weights noisy/missing modalities via reliability softmax, and applies causal multi-head cross-attention.",
            analogy:
              "Like an autonomous car trusting radar more than cameras the moment heavy fog degrades camera clarity.",
          },
          {
            stage: "Output",
            title: "Calibrated Attack Prediction & Deferral Flag",
            explanation:
              "Outputs both predicted attack class probabilities and a scalar uncertainty score so ambiguous zero-day events can be escalated to human SOC analysts.",
            analogy:
              "Instead of guessing blindly on an unfamiliar exam question, flagging it clearly for manual review.",
          },
        ],
        datasetAndMetrics: {
          datasets: ["UNSW-NB15", "CIC-IDS2017", "SWaT Cyber-Physical"],
          metrics: ["Macro-F1", "Zero-Day AUROC", "Expected Calibration Error (ECE)", "False Positive Rate"],
          setupSummary:
            "Evaluated in PyTorch using 5-second causal windows under clean and 10%–30% simulated modality dropout conditions.",
        },
        keyResults: [
          "Achieves 97.4% Macro-F1 on UNSW-NB15 and 98.6% on CIC-IDS2017 (+3.1% over standard transformer fusion).",
          "Retains performance within 1.8% F1 drop under 30% missing system logs (versus 8.4% drop for early concatenation).",
          "Reduces Expected Calibration Error (ECE) by 42% and achieves 0.94 AUROC on held-out zero-day attack families.",
        ],
        glossary: [
          {
            term: "Multimodal Fusion",
            englishTerm: "Multimodal Fusion",
            simpleExplanation:
              "Combining heterogeneous data streams (flows, logs, host metrics) into a unified latent representation for stronger prediction.",
            analogy: "Combining video replay and audio sensors to make a single referee call.",
          },
          {
            term: "Epistemic Uncertainty",
            englishTerm: "Epistemic Uncertainty",
            simpleExplanation:
              "Model uncertainty stemming from lack of training knowledge, typically spiking on out-of-distribution or zero-day attacks.",
            analogy: "Hesitation when navigating an unmapped neighborhood for the first time.",
          },
          {
            term: "Evidential Deep Learning",
            englishTerm: "Evidential Deep Learning",
            simpleExplanation:
              "Replaces deterministic softmax probabilities with Dirichlet evidence parameters to represent second-order confidence.",
            analogy: "Reporting how many independent witnesses support a claim rather than a bare yes/no.",
          },
          {
            term: "Causal Temporal Attention",
            englishTerm: "Causal Temporal Attention",
            simpleExplanation:
              "Masked sequence attention ensuring predictions at time t attend only to events at <= t for streaming deployment.",
            analogy: "Forecasting the next play using only past game footage without peeking ahead.",
          },
          {
            term: "Expected Calibration Error",
            englishTerm: "Expected Calibration Error (ECE)",
            simpleExplanation:
              "Measures alignment between predicted confidence and empirical accuracy across probability bins.",
            analogy: "If a weather forecast says 80% rain, it should actually rain on 8 out of 10 such days.",
          },
        ],
      },
      pass3: {
        authorLimitations: [
          "Evidential projection heads and cross-modal attention increase memory footprint and inference latency on constrained IoT edge routers.",
          "Fixed 5-second sliding windows cannot capture slow, multi-day Advanced Persistent Threat (APT) lateral movement.",
          "KL annealing schedules and temperature tau require dataset-specific hyperparameter tuning.",
        ],
        devilsAdvocateQuestions: [
          {
            question: "What happens if an attacker intentionally injects clean, benign-looking spoofed logs into one modality?",
            whyItMatters:
              "Low-uncertainty spoofed evidence could dominate the reliability gate unless cross-modal conflict is explicitly modeled.",
          },
          {
            question: "How sensitive is Causal Cross-Modal Attention to 2–3 second NTP clock skew across distributed hosts?",
            whyItMatters:
              "Real enterprise clusters often have minor timestamp drift that could misalign short 5-second attention windows.",
          },
          {
            question: "Does 98.6% F1 hold under extreme 0.01% attack base rates in live SOC traffic?",
            whyItMatters:
              "Benchmark datasets have artificially higher attack ratios than enterprise production backbones.",
          },
        ],
        researchGaps: [
          {
            title: "Conflict-Aware Adversarial Modality Gating",
            description:
              "Current gating rewards low single-branch uncertainty without penalizing inter-modality contradiction.",
            concreteNextStep:
              "Integrate Dempster-Shafer conflict mass regularization to detect poisoned or contradictory sensor feeds.",
          },
          {
            title: "Hierarchical Multi-Scale Memory for APTs",
            description:
              "Short 5-second windows miss slow multi-stage reconnaissance and exfiltration campaigns.",
            concreteNextStep:
              "Pair local temporal attention with a State-Space (Mamba) summary state spanning hours to days.",
          },
          {
            title: "Uncertainty-Preserving Edge Distillation",
            description:
              "Full transformer fusion exceeds the latency budget of inline gateway hardware.",
            concreteNextStep:
              "Distill Dirichlet concentration outputs into a lightweight 1D-CNN student model for sub-millisecond edge inference.",
          },
        ],
      },
      fourQuestions: {
        exactProblem:
          "Detecting known and zero-day cyber-attacks from noisy, incomplete multimodal network and host telemetry with calibrated uncertainty.",
        whyPreviousFailed:
          "Prior softmax fusion baselines remained overconfident under missing modalities and failed to align asynchronous log and flow streams causally.",
        secretSauce:
          "An Evidential Dirichlet Modality Gate that down-weights uncertain streams coupled with Causal Cross-Modal Temporal Attention.",
        limitsAndFailure:
          "Fails to capture multi-day APT chains due to short 5s windows, adds edge latency, and lacks cross-modal adversarial conflict defense.",
      },
      matrixRow: {
        paperTitleAndYear: "UMTF Cyber-Attack Detection (2025)",
        modalitiesOrInputs: "Network Flows + System Logs + Host Metrics",
        methodologyOrFusion: "Evidential Dirichlet Gate + Causal Cross-Modal Temporal Attention",
        dataset: "UNSW-NB15, CIC-IDS2017, SWaT",
        keyResults: "97.4%–98.6% Macro-F1; 42% lower ECE; 0.94 Zero-Day AUROC",
        limitations: "5s window misses APTs; higher edge latency; untested against spoofed-modality conflict",
      },
    },
  },
  userFourQuestions: {
    bn: {
      exactProblem:
        "অসম্পূর্ণ বা নয়েজি মাল্টিমোডাল সাইবার-টেলিমেট্রি ডেটা থেকে উচ্চ-নির্ভুলতা ও অনিশ্চয়তা-সচেতনভাবে সাইবার আক্রমণ শনাক্ত করা।",
      whyPreviousFailed:
        "আগের ফিউশন মডেলগুলো Softmax ব্যবহার করায় ডেটা মিসিং বা Zero-day আক্রমণেও অতিরিক্ত আত্মবিশ্বাসের সাথে ভুল অ্যালার্ম দিত এবং অসময়ের লগ-ফ্লো মেলাতে পারত না।",
      secretSauce:
        "Evidential Dirichlet Uncertainty গেট (যা নয়েজি মডালিটির ওজন কমায়) এবং Causal Cross-Modal Temporal Attention-এর সমন্বয়।",
      limitsAndFailure:
        "দীর্ঘমেয়াদি (APT) আক্রমণে ছোট উইন্ডো কাজ করে না, এজ ডিভাইসে ল্যাটেন্সি বেশি, এবং অ্যাডভার্সারিয়াল মডালিটি কনফ্লিক্ট পরীক্ষিত নয়।",
    },
    en: {
      exactProblem:
        "Detecting known and zero-day cyber-attacks from noisy, incomplete multimodal network and host telemetry with calibrated uncertainty.",
      whyPreviousFailed:
        "Prior softmax fusion baselines remained overconfident under missing modalities and failed to align asynchronous log and flow streams causally.",
      secretSauce:
        "An Evidential Dirichlet Modality Gate that down-weights uncertain streams coupled with Causal Cross-Modal Temporal Attention.",
      limitsAndFailure:
        "Fails to capture multi-day APT chains due to short 5s windows, adds edge latency, and lacks cross-modal adversarial conflict defense.",
    },
  },
};

export const DEMO_RELATED_WORK: RelatedWorkDraft = {
  latexDraft: `\\section{Related Work}
Recent advances in multimodal intrusion detection combine heterogeneous network flows with host-level telemetry to improve cyber-attack robustness. Rahman et al.~\\cite{rahman2025uncertainty} introduced Uncertainty-Aware Multimodal Temporal Fusion (UMTF), which replaces deterministic softmax fusion with Evidential Dirichlet gating and causal cross-modal attention to suppress dropped or noisy telemetry streams on UNSW-NB15 and CIC-IDS2017. While UMTF substantially improves zero-day calibration, its fixed 5-second temporal window struggles to model slow multi-day lateral movement and remains vulnerable to cross-modal spoofing conflicts.`,
  banglaWalkthrough:
    "এই Related Work ড্রাফটে প্রথমে মাল্টিমোডাল সাইবার-ডিটেকশন ক্ষেত্রের প্রেক্ষাপট তুলে ধরা হয়েছে, এরপর \\cite{rahman2025uncertainty} দিয়ে পেপারটির মূল পদ্ধতি (Evidential Dirichlet gating ও Causal Attention) এবং ডেটাসেট রেজাল্ট সংক্ষেপে যুক্ত করা হয়েছে, এবং শেষে ৫-সেকেন্ড উইন্ডোর সীমাবদ্ধতা দেখিয়ে আপনার নিজের গবেষণার জায়গা তৈরি করা হয়েছে। আরও ২–৩টি পেপার যোগ করে একসাথে সিলেক্ট করলে তুলনামূলক প্যারাগ্রাফ তৈরি হবে।",
  synthesisThemes: [
    {
      theme: "Uncertainty-Aware Multimodal Fusion",
      paperCiteKeys: ["rahman2025uncertainty"],
      comparisonSummary:
        "Uses Dirichlet evidence to down-weight noisy/missing modalities, reducing ECE by 42% compared to static softmax fusion.",
    },
  ],
  suggestedGapTransition:
    "However, existing temporal fusion detectors lack cross-modal conflict detection and long-horizon memory for multi-stage APT campaigns, motivating our proposed architecture.",
};
