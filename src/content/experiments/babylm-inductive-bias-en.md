---
title: Should Inductive Bias Live in the Architecture or the Data?
summary: On the 10M-word BabyLM track we compare Transformer, Gated DeltaNet, hybrid and LSTM backbones and test pre-pretraining on formal languages. Placing the inductive bias in the architecture improved the sample efficiency of grammatical generalization and synthetic rule reasoning; introducing it through pre-pretraining data gave no gain.
publishedAt: "2026-12-06 19:40:00"
language: en
translationKey: babylm-inductive-bias
routeSlug: babylm-inductive-bias
runs: 215
gpuHours: 20.8
compute: 1.0×10¹⁹ FLOPs
keywords:
  - BabyLM
  - Gated DeltaNet
  - inductive bias
  - pre-pretraining
  - sample efficiency
draft: false
comments: true
---

By the age of thirteen a child has heard roughly 100 million words and speaks their native language fluently. Today's large language models read hundreds of billions, even trillions, of words to reach comparable linguistic competence. A gap of three to four orders of magnitude suggests that these models learn very little from each word.

This project explores a different route: rather than adding training data, give the model part of the structure it would otherwise have to learn from data, that is, introduce an **inductive bias**, reducing the dependence on data volume while preserving performance.

The original proposal rested on an appealing intuition: people learn logic and mathematics before other knowledge, so perhaps a model should likewise be pretrained on formal knowledge before it learns natural language.

We tested this idea on the 10-million-word corpus of the BabyLM Challenge, completing 215 training runs within a single day. The outcome was somewhat unexpected:

**Inductive bias does improve sample efficiency, but only when it is placed in the model architecture; introduced through data in the form of pre-pretraining, it yields almost nothing.**

> **Key findings**
>
> - On grammatical acceptability judgements (BLiMP), the delta-rule linear recurrent network Gated DeltaNet reaches an effective data multiplier of about 1.5: a Transformer needs about 1.5 times as much data to match it. It has no advantage in language-modelling loss (bits-per-byte), however.
> - On synthetic logical reasoning its advantage is much larger: 7 to 21 points of balanced accuracy, and a Transformer needs 3.3 times as many training tokens to catch up.
> - Under a matched-token control, pre-pretraining on formal data brings no gain; concentrating the formal data at the start of training is even harmful.

---

## 1. Background and the original proposal

The original proposal, titled *Compositional Neuro-Symbolic Pretraining for Continual Knowledge Acquisition*, envisaged a model quite unlike today's mainstream: the backbone was not a Transformer but a 4-layer LSTM with only about 10 million parameters. The model would not answer questions directly; it would emit typed programs to be run by a deterministic symbolic executor. Fragments that recurred in successfully executed programs would be distilled into new abstractions and stored in an ever-growing abstraction library (library learning).

Training had four stages.

Stage 1 used 100,000 to 500,000 automatically verifiable synthetic examples to teach the model to compose types, variables, relations, rules and programs, i.e. formal knowledge;

Stage 2 aligned each logical structure with multiple natural-language phrasings;

Stage 3 trained domain knowledge together with ordinary text;

Stage 4 performed meta-training: each episode was a new domain, in which the model learned from a few examples and was then tested on new questions.

There were two goals, both required:

1. reduce the dependence on data while preserving performance;
2. make a substantive change to existing architectures, rather than simply scaling up a standard model.

## 2. Related work

Before starting, we reviewed the papers the proposal cited and the surrounding literature. The conclusions were not encouraging.

The practice closest to Stage 1 of the proposal is known in the literature as pre-pretraining (PPT): before regular language pretraining, the model is first trained for a while on synthetic data such as formal languages, logical derivations or programs. The largest gains are reported by Cheng, Aletras and Valentino in *Logic Before Language*: a 254M-parameter model trained first on about 2.5B tokens of logical derivations and then on 100B tokens of text reaches an average accuracy of 87.4% across 17 basic tasks, above 80.3% for bracket-language PPT and 77.3% for language-only training. But that study uses a single random seed, does not count the 2.5B PPT tokens against the training budget, selects evaluation tasks in a way that favours PPT, and improves perplexity by only about 1%.

A stricter comparison reaches the opposite conclusion. *Rethinking Pre-pretraining* by Stern, Rocktäschel, Locatelli and Ruis is the only study with a strict compute match. Allocating 1%, 5% or 10% of a fixed compute budget to PPT data such as bracket languages, neural cellular automata or code, they find that with only 100M natural-language tokens, every kind of PPT worsens validation bits-per-byte; simply repeating those 100M tokens a few more times beats every PPT curriculum. They also find that part of the previously reported PPT gains came from a poorly initialized baseline: changing the baseline's embedding initialization from N(0,1) to N(0,0.02) improves the baseline itself by 9.0%, erasing PPT's 5.4% advantage.

PPT is not without effect, though. In *Between Circuits and Chomsky* (ACL 2025 Outstanding Paper), Hu, Petty, Shi, Merrill and Linzen pre-pretrain on the k-Shuffle Dyck bracket language; Pythia-1B reaches the baseline's loss with only 1.1B tokens (30M of them PPT), a 33% saving. But there is an optimal number of PPT steps, beyond which results get worse. Fittschen, Messner, Choshen and Lippincott (*What Survives the Reset*) further find that such gains shrink as the amount of natural-language data grows.

What actually changed our direction was work on where the gains come from. Yamaguchi et al. (*Synthetic Pre-pretraining Survives Scale*) find that effective PPT tasks all require retrieving information precisely from specific positions in the context, and that the largest gains are on context-dependent tasks, while gains on the BLiMP grammar benchmark are unstable: only 1 of 12 is consistent. Fittschen et al. go further: transplanting only the previous-token heads and induction heads into a fresh model recovers 79% of the PPT gain, and a hand-constructed induction circuit recovers all of it without any PPT data at all — perplexity 70.5, versus 70.9 for full PPT and 88.4 with no intervention.

If what PPT teaches a model is in fact a retrieval mechanism, and that mechanism can be built into the model directly, then rather than letting the model acquire it from formal data, one should place it in the architecture.

Further evidence narrowed the direction. In a controlled comparison at BabyLM scale (BabyHGRN), gated linear RNNs perform on par with Transformers — HGRN2 57.5, xLSTM 57.0, Mamba 56.7, Transformer 56.0 — while a plain LSTM comes last at 54.8. The proposal's default backbone was precisely the weakest. A regression analysis over about 64 BabyLM 2024 submissions shows that sample efficiency is actually improved by innovations in the training objective (β=+4.5) and in architecture (β=+3.5), whereas curriculum learning that reorders data is ineffective or harmful (β=−3.6) and explicitly injected linguistic inductive biases are significantly harmful (β=−7.3). The GPT-BERT baseline (about 120M parameters), which mixes masked and causal objectives, remained unbeaten on the 2025 Strict track. As for looped (recurrent-depth) models that reuse the same layers repeatedly, Ouro LoopLM matches a 4B-parameter model with 1.4B parameters on 7.7T tokens, but there is no evidence of higher sample efficiency in the low-data regime, and it saves no compute.

## 3. Hypothesis and research questions

We therefore revised the proposal. The goal stayed the same — reduce the dependence on data while preserving performance — but where the inductive bias is introduced changed.

The new hypothesis is:

**With the amount of natural-language data fixed, place the inductive bias mainly in the architecture — a writable, overwritable associative memory plus an explicit retrieval mechanism (attention layers) — and mix in formal data only in small proportions counted against the training budget. Can such a model improve the sample efficiency of natural-language data and speed up the acquisition of new relational knowledge, without harming general language ability?**

The concrete changes were:

1. The backbone changes from an LSTM to a hybrid architecture that is mostly Gated DeltaNet with an attention layer every few layers; the LSTM serves as a reference and a Transformer as the control;
2. Formal data changes from "100,000 to 500,000 examples up front" to a sweep over mixture proportions, with a matched natural-language (data repetition) control;
3. The data budget is the 10M-word BabyLM track;
4. The abstraction library is deferred until executable structure shows positive evidence;
5. Looped depth is kept only as an ablation.

The study thus splits into four questions:
Q1: Which backbone has the highest sample efficiency on natural-language data? This is the new architecture question.
Q2: Does a small proportion of formal data give a net gain under a matched-token control, and is it more effective for recurrent networks than for Transformers? This corresponds to the proposal's curriculum.
Q3: Do these inductive biases speed up the acquisition of new knowledge? This corresponds to the learning mechanism.
Q4: Does executable structure bring additional, attributable gains? This corresponds to knowledge representation.

## 4. Measuring data efficiency

"Reducing the dependence on data" needs a computable definition. We use the **effective data multiplier**. First, a tuned Transformer is trained on 2.5M, 5M, 10M, 20M, 40M and 98M words (each smaller set a subset of the larger ones), giving its data scaling curve. The score of the model under test at 10M words is then interpolated on that curve to find how much data the Transformer needs to reach the same score, and divided by 10M (precisely, the 9.96M words of the official training set).

An effective data multiplier of 1.5 means that what the model under test achieves with 10M words, a Transformer needs 15M words to achieve; below 1, the model is less sample-efficient than the Transformer.

The measure has a flaw: on large data a small model saturates against its capacity, the curve flattens, and every method's effective data multiplier is overestimated. Estimates on small models should therefore be treated as preliminary.

## 5. Experimental setup

**Corpus.** Natural language comes from the BabyLM Challenge corpus. BabyLM is an open challenge to train language models within the amount of language a child is exposed to; its corpus includes transcribed child-directed speech, spoken dialogue, children's stories, film subtitles and Simple English Wikipedia. The main training set is the 9.96M words of the 10M-word track (Strict-Small). Under the 2025 rules, repeated epochs count towards the word budget, capped at 100M words, so at most 10 epochs are allowed. The subsets used to fit the data scaling curve come from the 98.03M-word corpus of the 100M-word track. The tokenizer is a BPE we trained ourselves, with a vocabulary of 16,384; an English word is split into about 1.57 tokens on average.

**Synthetic data.** Formal data comes from a generator we wrote. Each document is a small, randomly generated world:

1. Entities and relations are named with random pseudowords, so the model cannot draw on English common sense;
2. Each world contains facts, negated facts and rules; rules come from eight families — transitive closure, composition, inverse, symmetry, intersection, union, attribute filtering and siblinghood — and can be nested.
3. Answers follow a three-valued semantics under the open-world assumption: what can be derived is true; what is explicitly negated, or cannot be derived for a relation declared under the local closed-world assumption, is false; everything else is unknown. Reference answers are computed by an independent reasoner, with proofs.

Below is a document the generator produced in natural-language format (some facts omitted):

```
<nl> tepi rolos gunu. nulu is lotued by tepi. it is known that pipa rolos gito. …… bumo lotus zomi.
x zenos y when x lotus y or x rolos y. x kipages y when some z lotus x and z lotus y.
the lists for lotu, kipage are complete.
question: is it true that pipa lotus gunu? answer: no.
question: does bida zeno zomi? answer: unknown.
question: can we conclude that zoti zenos vemi? answer: yes. </nl>
```

`lotu` is declared closed (its list is complete), so the underivable "pipa lotus gunu" is answered no; `zeno` carries no such declaration, so when a fact cannot be derived the answer can only be unknown. The generator also supports a symbolic format, rule induction (the definition of one relation is hidden and only a few labelled examples are given), semantic parsing (natural language to symbols) and program synthesis (natural language to programs); examples are in Appendix A.

As a control we also prepared the PPT data most used in the literature: the shuffle-Dyck bracket language, with 64 bracket types each matched separately and free to interleave with one another. It contains no logical content at all; it only trains the model to remember which brackets are open and to match the corresponding position.

**Evaluation.** Language ability is measured with two metrics. The first is bits-per-byte (bpb), the average number of bits per byte the model needs on validation text; lower is better, and it is used only for hyperparameter selection. The second is BLiMP: 67,000 pairs of English sentences differing in one place, one grammatical and one not, such as *Many girls insulted themselves.* and *Many girls insulted herself.*; a pair counts as correct if the model assigns the grammatical sentence a higher probability.

Reasoning is evaluated on synthetic test sets split by structure: one in-distribution; one containing only three rule nestings never seen in training, testing compositional generalization; one with reasoning chains of 8 to 12 steps, testing length generalization; one phrased in English sentence templates not seen in training, testing generalization over surface form; and several sets of rule-induction problems. The three answer classes are unbalanced, so always predicting the majority class already scores about 40%; we therefore report **balanced accuracy**, the mean of the per-class recalls.

**Models.** All six backbones are held to about 25M non-embedding parameters (width 512, about 8 layers) and share one block structure; only the sequence-mixing layer (token mixer) differs:

- **T**: a standard Llama-style Transformer, the control;
- **Tc**: T with a short convolution on the attention q/k/v, giving previous-token information explicitly;
- **Tgb**: T with half of its training steps using a GPT-BERT-style masked prediction objective;
- **G**: Gated DeltaNet;
- **H**: a hybrid, with attention in layers 4 and 8 and Gated DeltaNet elsewhere;
- **L**: LSTM.

Gated DeltaNet is the central object of this study. It is a linear-time recurrent network whose state is a matrix rather than a vector, and can be viewed as a key → value associative memory of fast weights. For each token it reads, it produces a key and a value, and writes into its state only the **error** between the target value and what the memory currently returns for that key:

$$
S_t=\alpha_t S_{t-1}+\beta_t\,k_t\,\big(v_t-\alpha_t S_{t-1}^{\top}k_t\big)^{\top}.
$$

The delta rule lets it overwrite an old association instead of merely accumulating, and the gate $\alpha_t$ handles forgetting. This is exactly the writable, overwritable associative memory we wanted. Its limitation is the finite capacity of its state: precise long-range retrieval is weaker than with attention, which is why the hybrid H inserts an attention layer every four layers as an explicit retrieval mechanism.

**Hyperparameter search protocol.** The literature shows that unfair comparisons manufacture spurious gains, so every backbone is searched over the same learning-rate grid, extended outwards whenever the optimum falls on the grid's edge; then, at each backbone's own best learning rate, regularization is tuned over the same dropout grid. Once configurations are locked, each is run with three random seeds and compared through paired differences under the same seed. Model selection uses validation bpb only, and smallest effect sizes of interest were fixed in advance: 0.01 bpb, 1 point of BLiMP and 3 points of reasoning accuracy.

In practice, on a single H200 a 25M-parameter Transformer processes 640k to 680k tokens per second, so 10 epochs over 10M words take about four minutes. Model size is therefore not limited by compute but by how many parameters 10M words can reasonably support: about 25M parameters for the pilot experiments and about 90M for the main experiments, close to the baseline size commonly used in BabyLM.

## 6. Validating the evaluation

The first pilot run (P0) trained 11 configurations for 40M tokens each, 70% BabyLM text and 30% synthetic data. Every run converged normally — and every reasoning metric stayed at chance.

The problem lay not in the models but in the evaluation itself. Raw accuracy was distorted by class imbalance; some rule-induction problems were too long and got truncated; and 40M tokens of mixed training were never going to be enough to learn these tasks. Comparing models with such metrics yields nothing but noise.

We therefore rebuilt the test sets: overlong problems were removed, each set's majority-class baseline was recorded, balanced accuracy was used throughout, and a **positive control** was added — a model trained on synthetic data alone, to confirm first that the tasks are learnable at all. The validity criterion: balanced accuracy at least 15 points above chance, and raw accuracy at least 5 points above the majority-class baseline.

P0 gave one more warning. In such short training the Transformer actually had the worst bpb (1.75, against 1.64 to 1.67 for the others), an ordering that reversed completely once training was sufficient; the looped variants were worse than their standard counterparts and were not pursued further.

## 7. How hyperparameter tuning changes the conclusion

The first step of the formal comparison was the learning-rate search. The optima for G and H kept landing on the upper edge of the grid; only after extending it to 8e-3 and testing 1.6e-2 did we confirm the optimum at 8e-3, four times the Transformer's (2e-3). Had all models shared 2e-3, G would have been underestimated by about 0.09 bpb.

Tuning the learning rate alone was not enough. Ten epochs over 10M words make the models overfit badly, and the degree of overfitting differs greatly between backbones:

| Backbone | Learning rate only | Plus dropout | Improvement |
|---|---|---|---|
| Transformer (T) | 1.4853 | 1.4461 | −0.039 |
| Gated DeltaNet (G) | 1.5311 | 1.4580 | −0.073 |
| Hybrid (H) | 1.5423 | 1.4651 | −0.077 |

*Validation bpb, lower is better. The full tuning grid is in Appendix B.*

Looking only at the first column, the conclusion would be that **recurrent networks trail the Transformer by 0.05 bpb and changing the architecture is not worth it**. Same models, same data: whether the hyperparameter search was thorough is enough to decide the direction of the conclusion.

## 8. Backbone comparison and sample efficiency (Q1)

With configurations locked, each backbone was run with three random seeds:

| Backbone | Validation bpb ↓ | BLiMP ↑ |
|---|---|---|
| Transformer (T) | **1.4499 ± 0.0037** | 68.5 ± 1.4 |
| Gated DeltaNet (G) | 1.4589 ± 0.0081 | **71.3 ± 1.3** |
| Hybrid (H) | 1.4646 ± 0.0027 | 70.4 ± 0.1 |
| T + short convolution (Tc) | 1.4883 ± 0.0274 | 65.8 ± 0.6 |
| T + masked objective (Tgb) | 1.5080 ± 0.0028 | 64.5 ± 1.0 |
| LSTM (L) | 1.5624 ± 0.0011 | 67.8 ± 0.4 |

*Mean ± standard deviation over three seeds. Locked configurations for each backbone are in Appendix B.*

The two metrics rank the models in opposite orders. The Transformer has the lowest language-modelling loss, ahead of G by about 0.009 bpb and of H by about 0.015, on all three seeds. On grammatical acceptability, however, G and H beat the Transformer on all three seeds: G by 2.8 points on average (per-seed differences from 0.5 to 5.1) and H by 1.9 (from 0.2 to 2.8).

One possible explanation is that the write-and-overwrite memory of the delta rule favours abstracting syntactic regularities, while attention is better at copying tokens verbatim from context, which contributes more to bpb. This is only a conjecture; we ran no mechanistic interpretability experiments to test it.

The other three variants all did worse. The proposal's LSTM trails by 0.11 bpb, in line with the literature. Adding a short convolution to the Transformer (Tc) was unstable and worse. Our simplified reproduction of GPT-BERT's masked objective (Tgb) was also worse — though neither its masking rate nor its mixing ratio was tuned.

To convert these scores into effective data multipliers we first need the Transformer's data scaling curve:

| Training words | 2.5M | 5M | 10M | 20M | 40M | 98M |
|---|---|---|---|---|---|---|
| Validation bpb | 1.7836 | 1.5975 | 1.4629 | 1.3752 | 1.3098 | 1.2525 |
| BLiMP | 57.0 | 61.6 | 69.1 | 73.8 | 75.2 | 77.2 |

*The best dropout (0, 0.1 or 0.2) is selected separately at each data size.*

The more data, the less regularization is needed: the best dropout falls from 0.2 to 0.1. Every point must therefore be tuned separately; otherwise the curve sits too low at the large-data end and every effective data multiplier is overestimated. In addition, a 10M-word subset cut from the 100M-word corpus differs in source composition from the official 10M-word training set, and the same Transformer differs by 0.013 bpb and 0.6 BLiMP points between the two. We shifted the whole curve so that it agrees with the official training set at 10M words.

The result: G's effective data multiplier on BLiMP is **1.50** — the grammatical level it reaches with 10M words takes a Transformer about 15M words — and H's is 1.32. On bpb, however, the multipliers of G and H are only 0.96 and 0.93: measured by language-modelling loss, they are not more sample-efficient. All other variants have multipliers below 1; the LSTM's on bpb is only 0.56.

This result must be read with caution. Each point on the curve has a single seed, and BLiMP varies by about 1.4 points between seeds, equivalent to roughly 20% of the data. As a rough estimate, G's effective data multiplier lies somewhere between 1.2 and 1.9, and H's interval already includes 1. More importantly, three seeds are not enough to make the BLiMP advantage statistically significant: a rough paired t-test gives p ≈ 0.17 for G versus T and p ≈ 0.16 for H. Confirming this conclusion needs more seeds.

## 9. Comparison on synthetic reasoning

The advantage in language ability is modest. What about the logical reasoning the original proposal cared most about? The positive-control experiment gives a clearer answer. We trained three backbones on synthetic logic data alone, for 300M tokens each with three seeds:

| Test set | T | G | H |
|---|---|---|---|
| Reasoning, in-distribution | 0.567 | 0.632 | 0.638 |
| Reasoning, unseen rule compositions | 0.610 | 0.649 | 0.699 |
| Reasoning, longer chains | 0.545 | 0.618 | 0.638 |
| Natural-language reasoning, in-distribution | 0.473 | 0.612 | 0.631 |
| Natural-language reasoning, unseen compositions | 0.468 | 0.686 | 0.679 |
| Natural-language reasoning, unseen phrasing | 0.454 | 0.605 | 0.597 |
| Fact retrieval (no reasoning needed) | 0.383 | 0.523 | 0.594 |

*Balanced accuracy, chance 0.33; mean over three seeds.*

The hybrid H beats the Transformer on every seed and every reasoning test, by 7 to 21 points on average. G does almost as well, falling slightly behind on only one test for one seed. On the in-distribution symbolic reasoning test, for example, H leads by 0.06 to 0.09 on each of the three seeds, with a paired t-test p ≈ 0.02. The Transformer needs to train to 1B tokens — 3.3 times the data — to match what G and H reach at 300M tokens; trained on to 1B tokens, G and H pull ahead again (Appendix B).

The most surprising row is the last. Fact retrieval only requires finding a fact stated explicitly in the context, with no reasoning at all. This should be exactly what attention does best, yet it is where the Transformer falls furthest behind.

We naturally suspected the hyperparameters: these comparisons all used a learning rate of 1e-3, which might disadvantage the Transformer.

An additional learning-rate sweep ruled this out: at every learning rate from 5e-4 to 4e-3, G and H score above the Transformer's best — averaged over the five reasoning test sets, T's best balanced accuracy is 0.586, G's 0.658 and H's 0.660. The one caveat is that the Transformer's optimum falls on the lower edge of the grid.

So where does the advantage come from? Tc, with its short convolution, shows no consistent gain across the three seeds, and the LSTM does not even pass the validity criterion; what makes the difference is the writable, overwritable associative memory implemented by the delta rule.

There are counterexamples, too. On rule induction — given a few examples, induce a new rule in context — the delta memory has no advantage, and on one natural-language test set the Transformer is clearly better (0.711, against 0.581 for G and 0.590 for H). It seems the delta memory is good at learning rules into its parameters and then reasoning with them, not at few-shot rule induction through in-context learning.

## 10. The effect of pre-pretraining on formal data (Q2)

Now back to the core idea of the original proposal: if a model is first pretrained on formal data and then learns natural language, does it learn better?

We ran a set of controlled experiments on the best configuration of each of T, G and H. Natural language is always 10 epochs over 10M words; on top of that, formal data making up 5%, 10% or 20% of the total is added, either the logic mixture or the bracket language. The data order takes one of two forms: the proposal's front-loading (all formal data first, then natural language), or uniform interleaving.

The key is the control: the same total number of training tokens, but with the extra share made entirely of natural language, i.e. repeating the same 10M-word corpus for another 0.5 to 2.5 epochs. Only by beating this control can formal data be said to have distinctive value.

The results are quite consistent. **Front-loading formal data is harmful**: front-loaded bracket language worsens bpb by 0.024 to 0.085 for every backbone at every proportion; front-loaded logic data does worse than interleaving in 7 of 9 combinations; and when interleaved, formal data is almost indistinguishable from the same amount of repeated natural language:

| Backbone | Condition | Δ bpb | Δ BLiMP |
|---|---|---|---|
| T | Logic, interleaved 10% | −0.0017 | +0.31 |
| T | Brackets, interleaved 10% | −0.0002 | −0.83 |
| T | Logic, interleaved 20% | +0.0003 | −0.33 |
| G | Logic, interleaved 10% | +0.0019 | −0.33 |
| G | Brackets, interleaved 10% | +0.0019 | −0.27 |
| G | Logic, interleaved 20% | +0.0041 | +0.27 |
| H | Logic, interleaved 10% | **−0.0064** | +0.83 |
| H | Brackets, interleaved 10% | +0.0003 | −0.64 |
| H | Logic, interleaved 20% | +0.0016 | +0.00 |

*Formal-data condition minus the matched natural-language repetition condition, mean of paired differences over three seeds; negative bpb and positive BLiMP mean the formal data is better. See Appendix B.*

The only exception is the hybrid with 10% interleaved logic data: all three seeds beat the control, by 0.0064 bpb and 0.83 BLiMP points, and the effect is larger on H than on T. The literature happens to leave open whether formal data helps recurrent networks with weaker retrieval more than it helps Transformers, and this signal echoes that question. But it disappears at 20%, is absent on G, does not reach the pre-registered smallest effect size of interest, and is not significant after correction for multiple comparisons.

At this scale, therefore, the hypothesis of **pretraining on formal data first and then learning natural language** does not hold.

## 11. Unfinished experiments

Only half of the main-scale experiments were completed. We scaled the models up to about 90M non-embedding parameters (width 768, 12 layers) and finished the hyperparameter grids for G and H; the Transformer runs were interrupted when the experiments stopped. The results so far are not encouraging: with about 3.4 times the parameters, bpb is slightly worse than for the small models (G from 1.4580 to 1.4690). Ten million words cannot support a larger model, and overfitting gets worse. A dropout of 0.3, the top of the grid, is best for both backbones, so regularization is not yet properly tuned. BLiMP does rise slightly, to about 72. Without a Transformer baseline, no comparison is possible at this scale.

The first measurement of new-knowledge acquisition (Q3) failed. We fine-tuned the positive-control models on 64 to 1,024 problems from a new rule family, expecting accuracy to rise monotonically with the number of examples. Instead, every backbone dropped at 256 problems; training loss kept falling while accuracy barely moved, and per-class recall swung wildly. Fine-tuning mainly shifted the model's prior preference among the three answers (label bias) rather than teaching it the new rule. The measurement itself failed its validity check, and we drew no conclusions about the backbones from it.

## 12. Discussion and conclusions

Back to the original question: can we get a model that depends less on data while keeping its performance? Partly — but it depends on what **performance** means.

Bringing a writable, overwritable associative memory — the delta rule of Gated DeltaNet — into the architecture gave better grammatical generalization (an effective data multiplier of about 1.3 to 1.5) and clearly stronger rule reasoning (worth roughly three times the data), but it did not lower language-modelling loss, nor did it improve few-shot rule induction in context. And the pre-pretraining on formal data that the original proposal relied on brought no gain at all under a fair control.

If it must come down to one sentence: **inductive bias belongs in the architecture, not in a curriculum of training data.** The same capacity to store and retrieve information gave steady gains when built into the architecture, and almost nothing when acquired from formal data. This agrees in direction with the finding in the literature that **a hand-constructed induction circuit can replace pre-pretraining**.

There are also two methodological lessons:

1. A fair hyperparameter search can reverse a conclusion: for the same models, whether learning rate and regularization were tuned per backbone decided whether the recurrent networks were "clearly behind" or "ahead on grammar";
2. Validate the evaluation first: a metric stuck at chance cannot be used to compare anything.

The evidence of this study still has clear limitations:

1. The main conclusions come from models of about 25M parameters; the main-scale comparison is unfinished;
2. The linguistic advantage rests on only three seeds and is not statistically significant;
3. The data scaling curve has a single seed;
4. Licensed evaluations such as EWoK could not be used;
5. Whether the advantage on synthetic reasoning transfers to real natural-language reasoning has not been tested.

The first piece of follow-up work is to bring the three backbones at pilot scale to 8 to 10 seeds each (each run takes only about four minutes) and check whether the grammatical advantage holds. If it does, the next steps are to complete the Transformer baseline and a properly tuned GPT-BERT at main scale, evaluate with the official BabyLM pipeline, and refit the data scaling curve at main scale.

---

## Appendix

### A. Methods

**Training.** AdamW (β₁=0.9, β₂=0.95, weight decay 0.1, gradient clipping 1.0); 131,072 tokens per step (128 sequences of length 1024); bf16 mixed precision; embeddings initialized from N(0, 0.02). The learning rate follows a WSD schedule: linear warm-up over the first 3M tokens, then constant, then a linear decay to 0.1 of the peak over the final 20% of steps. Dropout is applied to the residual outputs of every mixing layer and feed-forward layer. Each model is trained on a single H200.

**Hyperparameter search protocol.** The learning-rate grid is {5e-4, 1e-3, 2e-3, 4e-3} with dropout 0, selected by validation bpb; an optimum on the edge extends the grid by one step. The second stage compares dropout {0.1, 0.2, 0.3} (10 epochs) with dropout 0 (5 epochs only, equivalent to early stopping) at the best learning rate, with the same edge rule; this stage was added after the recurrent networks were seen to overfit badly and before any backbone's configuration was locked. Seeds 1 and 2 were run after locking. Smallest effect sizes of interest: 0.01 bpb, 1.0 point of BLiMP and 3 points of balanced reasoning accuracy. Multiple comparisons within a question are corrected with the Holm method.

**Backbones.** Every backbone uses the block "RMSNorm → sequence-mixing layer → residual" plus "RMSNorm → SwiGLU feed-forward → residual"; context length 1024; word embeddings of about 8.4M parameters.

| Code | Sequence-mixing layer | Layers | Non-embedding parameters |
|---|---|---|---|
| T | Multi-head causal self-attention + RoPE (Llama-style) | 8 | 24.9M |
| Tc | T with a zero-initialized, residual causal depthwise convolution (kernel 4) on q/k/v | 8 | 25.0M |
| Tgb | As T; 50% of training steps use masked next-token prediction (MNTP), with bidirectional attention on those steps | 8 | 24.9M |
| G | Gated DeltaNet (fla 0.6.0, head dimension 64) | 8 | 27.1M |
| H | Attention in layers 4 and 8, Gated DeltaNet elsewhere | 8 | 26.6M |
| L | LSTM, each layer followed by SwiGLU | 6 | 25.0M |

Masking in Tgb: on the selected training steps, 15% of the prediction positions are chosen at random and their input tokens replaced with a mask token 80% of the time, a random token 10% of the time, and left unchanged 10% of the time; on the other steps and at evaluation it is an ordinary causal language model. This is a simplified reproduction of GPT-BERT. P0 had three further variants: Lplan (the proposal's original 4-layer LSTM, 8.4M non-embedding parameters), Tloop and Hloop (looped-depth versions). The main scale uses width 768 and 12 layers, with 92.4M non-embedding parameters for G and 90.5M for H.

**Throughput and memory.** One layer, forward plus backward (d=768, sequence length 1024, bf16): attention 15.7M tokens per second, Gated DeltaNet 3.8M, cuDNN LSTM 0.71M. Whole-model single-GPU throughput: at pilot scale, T 640k to 680k tokens per second, G and H 640k to 650k, Tc about 460k, L about 400k, with peak memory under 16 GiB; at main scale about 265k tokens per second, with peak memory 27.5 GiB.

**Data sizes.** The BabyLM 10M-word training set has 9.96M words (15.68M tokens), so 10 epochs come to 156.8M tokens; the 100M-word training set has 98.03M words (155.5M tokens); the validation set has 9.41M words, and bpb is computed on its first 2M tokens. The tokenizer is a BPE with a vocabulary of 16,384, trained on the 10M-word training set plus 15,000 synthetic documents.

**Synthetic data generator.** Rules are function-free Horn rules in eight families: transitive closure, composition, inverse, symmetry, intersection, union, attribute filtering and siblinghood. The reference reasoner uses semi-naive evaluation, checked against a naive fixpoint algorithm. The five formats and their shares of the logic mixture are symbolic (35%), natural language (20%), rule induction (30%), program (10%) and parsing (5%), with 120M, 60M, 60M, 30M and 20M synthetic tokens generated respectively. The loss is computed only on questions, answers, proofs, parses and programs, not on the randomly generated world content.

Symbolic format (slightly truncated):

```
<sym> rels nofoki/2 zare/2 nigumu/2 zisi/2 ;
f15 : zare(tamo,disa) ; f9 : nofoki(ruva,fuku) ; f8 : nofoki(ruva,fona) ; f3 : nofoki(fari,ruva) ;
f2 : nofoki(disa,fari) ; f4 : nofoki(fari,tamo) ; n1 : not zare(tura,disa) ; ……
r1 : nigumu(X,Z) :- nofoki(X,Y), nofoki(Y,Z) ;
r2 : zisi(X,Y) :- nigumu(X,Y), zare(X,Y) ;
retract f10 ? zisi(tamo,disa) => unknown ;
? nigumu(fona,fona) => unknown ;
? nigumu(fari,fona) => true because f3 f8 r1 ;
? nofoki(fuku,_) => tura ... ;
? nigumu(disa,tamo) => true because f2 f4 r1 ; </sym>
```

`rels` declares the relations and their arities; entries starting with `f` and `n` are facts and negated facts; `r1` is a composition rule (if X reaches Z in two `nofoki` steps, then `nigumu(X,Z)` holds) and `r2` an intersection rule. Questions include judgements with proofs (`true because f3 f8 r1`), set queries (`nofoki(fuku,_)`) and counterfactuals (`retract f10`: answer after withdrawing fact f10).

Rule-induction format (slightly truncated):

```
<ep> rels gilipu/2! bozo/2! fuzi/2 ; f1 : gilipu(dona,losi) ; f20 : bozo(nifi,susi) ; …(26 facts in all)
examples fuzi : fuzi(losi,buze) = unknown ; fuzi(piso,buze) = unknown ; fuzi(malo,fulu) = unknown ;
fuzi(malo,losi) = true ;
? fuzi(losi,fulu) => true ;
? fuzi(dona,sotu) => true ; </ep>
```

Here the definition of `fuzi` (some combination of `gilipu` and `bozo`) is hidden; `!` marks a relation under the local closed-world assumption. The two remaining formats are semantic parsing, which translates a natural-language sentence into symbolic facts or rules, and program synthesis, which translates a natural-language question into a short program in a restricted DSL whose execution by the reference executor gives the answer (prepared for Q4).

**Bracket language.** 64 bracket types, opening probability 0.5, maximum depth 64, length 64 to 1000; brackets reuse 128 ordinary tokens of the tokenizer; 60M training tokens in all.

**Test sets.**

| Test set | Contents | Size |
|---|---|---|
| Reasoning, in-distribution | Worlds drawn from the training distribution | 1,800 per set |
| Unseen rule compositions | Only three nestings never seen in training: closure∘inverse, closure∘composition, sibling∘closure | 1,800 per set |
| Longer chains | Reasoning chains of 8 to 12 steps | 1,800 per set |
| Unseen phrasing | Two English sentence templates not seen in training | 1,800 |
| Rule induction | k examples given (k from 0 to 32) | 600 per set |

Each problem has three options (true, false, unknown), scored by the log-probability the model assigns to each candidate answer. The rebuilt test sets exclude problems longer than 1,000 tokens in total, which removes 121 to 140 problems from each symbolic rule-induction set with k=32. Majority-class baselines are 0.40 to 0.46 on reasoning problems and 0.47 to 0.58 on rule induction. The validity criterion for the positive control: on the in-distribution set, balanced accuracy at least 15 points above chance and raw accuracy at least 5 points above the majority-class baseline.

### B. Additional results

**Stage-one learning-rate grid** (validation bpb, dropout 0, seed 0; best in bold):

| Backbone | 2.5e-4 | 5e-4 | 1e-3 | 2e-3 | 4e-3 | 8e-3 |
|---|---|---|---|---|---|---|
| T | | 1.4967 | 1.4947 | **1.4853** | 1.5021 | |
| Tc | | 1.4882 | 1.4899 | 1.4894 | **1.4837** | 2.0784 (diverged) |
| Tgb | | 1.5323 | 1.5067 | **1.5053** | 1.6934 | |
| G | | 1.6497 | 1.6493 | 1.6199 | 1.5795 | **1.5311** |
| H | | 1.6182 | 1.6118 | 1.5776 | 1.5605 | **1.5423** |
| L | 1.6027 | **1.5684** | 1.5996 | 1.6206 | 1.6111 | |

G and H are worse at 1.6e-2; for G, dropout 0.4 and 0.5 are both worse than 0.3; training for only 5 epochs is worse for every backbone (e.g. 1.5408 for T).

**Locked configurations.** T: learning rate 2e-3, dropout 0.2; G: 8e-3, 0.3; H: 8e-3, 0.2; Tc: 4e-3, 0.1; Tgb: 2e-3, 0; L: 5e-4, 0.1. All trained for 10 epochs.

**Paired differences from T** (mean over three seeds; brackets give the minimum and maximum over the three seeds, not a confidence interval):

| Comparison | Δ bpb (positive = worse than T) | Δ BLiMP (positive = better than T) |
|---|---|---|
| G − T | +0.0089 [+0.0010, +0.0139] | +2.8 [+0.5, +5.1] |
| H − T | +0.0147 [+0.0115, +0.0190] | +1.9 [+0.2, +2.8] |
| Tc − T | +0.0383 [+0.0225, +0.0694] | −2.7 [−3.6, −2.1] |
| Tgb − T | +0.0580 [+0.0574, +0.0592] | −4.0 [−4.6, −3.1] |
| L − T | +0.1124 [+0.1094, +0.1150] | −0.7 [−2.5, +0.6] |

**Effective data multipliers.** Computed after shifting the curve by −0.0130 bpb and −0.59 BLiMP. The shifted curve: bpb 1.7705, 1.5845, 1.4499, 1.3621, 1.2968, 1.2394; BLiMP 56.4, 61.0, 68.5, 73.3, 74.7, 76.6.

| Backbone | Effective data multiplier (bpb) | Effective data multiplier (BLiMP) |
|---|---|---|
| G | 0.96 | 1.50 |
| H | 0.93 | 1.32 |
| L | 0.56 | 0.94 |
| Tc | 0.82 | 0.78 |
| Tgb | 0.74 | 0.69 |

**Paired differences in the positive control** (balanced accuracy, mean over three seeds [minimum, maximum]):

| Test set | H − T | G − T |
|---|---|---|
| Reasoning, in-distribution | +0.072 [+0.061, +0.091] | +0.065 [+0.035, +0.090] |
| Unseen rule compositions | +0.089 [+0.063, +0.119] | +0.039 [−0.005, +0.086] |
| Longer chains | +0.093 [+0.073, +0.105] | +0.073 [+0.049, +0.090] |
| Natural language, in-distribution | +0.158 [+0.042, +0.242] | +0.139 [+0.019, +0.233] |
| Natural language, unseen compositions | +0.211 [+0.093, +0.314] | +0.218 [+0.093, +0.312] |
| Natural language, unseen phrasing | +0.143 [+0.023, +0.230] | +0.151 [+0.034, +0.229] |
| Fact retrieval | +0.211 [+0.086, +0.295] | +0.140 [+0.060, +0.216] |

Validity: T, G and H pass on all reasoning sets and on rule induction with k≥4; L fails everywhere; Tc fails on natural-language reasoning (seed 0). Tc's paired differences from T swing from −0.25 to +0.19 across test sets. T varies greatly between seeds on natural-language reasoning, with a standard deviation of about 0.1. On rule induction: for symbolic problems with k=4, T, G and H score 0.588, 0.604 and 0.604; for symbolic problems with k=16, H is 0.058 below T; for natural-language unseen compositions with k=16 they score 0.711, 0.581 and 0.590.

**Training to 1B tokens** (balanced accuracy, seed 0):

| Test set | T 1B | G 300M | H 300M | G 1B | H 1B |
|---|---|---|---|---|---|
| Reasoning, in-distribution | 0.63 | 0.64 | 0.64 | 0.72 | 0.72 |
| Unseen rule compositions | 0.68 | 0.67 | 0.71 | 0.75 | 0.75 |
| Longer chains | 0.63 | 0.62 | 0.64 | 0.71 | 0.71 |
| Natural language, in-distribution | 0.62 | 0.61 | 0.64 | 0.67 | 0.64 |
| Natural language, unseen compositions | 0.65 | 0.68 | 0.68 | 0.72 | 0.70 |

**Learning-rate sweep for the positive control** (seed 0, mean balanced accuracy over the five reasoning sets):

| Learning rate | 5e-4 | 1e-3 | 2e-3 | 4e-3 |
|---|---|---|---|---|
| T | **0.586** | 0.571 | 0.338 (training collapsed) | not finished |
| G | 0.649 | 0.646 | **0.658** | 0.636 |
| H | 0.615 | **0.660** | 0.640 | 0.598 |

**Formal-data mixtures, all conditions for seed 0** (change in bpb relative to the baseline without formal data, negative is better; baselines: T 1.4461 / BLiMP 70.1, G 1.4580 / 70.6, H 1.4651 / 70.3):

| Condition | T | G | H |
|---|---|---|---|
| Natural-language repetition 5% | −0.0006 | −0.0027 | −0.0064 |
| Logic, interleaved 5% | −0.0014 | +0.0004 | −0.0016 |
| Logic, front-loaded 5% | +0.0048 | −0.0004 | −0.0067 |
| Brackets, interleaved 5% | +0.0017 | −0.0003 | +0.0039 |
| Brackets, front-loaded 5% | +0.0470 | +0.0286 | +0.0537 |
| Natural-language repetition 10% | −0.0032 | −0.0069 | −0.0011 |
| Logic, interleaved 10% | −0.0027 | −0.0078 | −0.0054 |
| Logic, front-loaded 10% | +0.0068 | +0.0009 | +0.0010 |
| Brackets, interleaved 10% | −0.0020 | −0.0106 | −0.0039 |
| Brackets, front-loaded 10% | +0.0399 | +0.0240 | +0.0290 |
| Natural-language repetition 20% | −0.0106 | −0.0129 | −0.0100 |
| Logic, interleaved 20% | −0.0055 | −0.0110 | −0.0041 |
| Logic, front-loaded 20% | +0.0097 | −0.0055 | −0.0028 |
| Brackets, interleaved 20% | −0.0022 | +0.0029 | −0.0048 |
| Brackets, front-loaded 20% | +0.0267 | +0.0854 | +0.0669 |

**Formal data minus matched natural-language repetition, ranges over seeds** (mean of paired differences over three seeds [minimum, maximum]):

| Backbone | Condition | Δ bpb | Δ BLiMP |
|---|---|---|---|
| T | Logic, interleaved 10% | −0.0017 [−0.0052, +0.0005] | +0.31 [−0.16, +0.71] |
| T | Brackets, interleaved 10% | −0.0002 [−0.0023, +0.0012] | −0.83 [−1.13, −0.24] |
| T | Logic, interleaved 20% | +0.0003 [−0.0023, +0.0052] | −0.33 [−1.06, +0.04] |
| G | Logic, interleaved 10% | +0.0019 [−0.0009, +0.0036] | −0.33 [−0.90, +0.50] |
| G | Brackets, interleaved 10% | +0.0019 [−0.0037, +0.0094] | −0.27 [−1.55, +1.44] |
| G | Logic, interleaved 20% | +0.0041 [−0.0029, +0.0131] | +0.27 [−1.76, +1.79] |
| H | Logic, interleaved 10% | −0.0064 [−0.0122, −0.0027] | +0.83 [−0.00, +1.26] |
| H | Brackets, interleaved 10% | +0.0003 [−0.0028, +0.0056] | −0.64 [−1.40, +0.54] |
| H | Logic, interleaved 20% | +0.0016 [−0.0060, +0.0058] | +0.00 [−1.05, +0.87] |

The effect of 10% interleaved logic data is 0.0047 bpb larger on H than on T, in the same direction on all three seeds.

**Main scale** (about 90M non-embedding parameters, seed 0):

| Run | Validation bpb | BLiMP |
|---|---|---|
| G, learning rate 4e-3, dropout 0.3 | **1.4690** | 72.0 |
| G, learning rate 8e-3, dropout 0.3 | 1.4751 | 71.9 |
| G, learning rate 8e-3, dropout 0.2 | 1.4944 | 70.9 |
| G, learning rate 4e-3, dropout 0.2 | 1.5082 | 71.7 |
| H, learning rate 8e-3, dropout 0.3 | 1.4710 | 71.0 |
| H, learning rate 4e-3, dropout 0.3 | 1.4859 | 71.8 |
| H, learning rate 8e-3, dropout 0.2 | 1.4806 | 70.9 |
| H, learning rate 4e-3, dropout 0.2 | 1.4990 | **72.5** |

**New-knowledge acquisition, first version** (balanced accuracy on symbolic rule induction with k=4, mean over three checkpoint seeds; fine-tuning learning rate 3e-4, 3 epochs, batch size 16):

| Fine-tuning problems n | 0 | 64 | 256 | 1024 |
|---|---|---|---|---|
| T | 0.589 | 0.564 | 0.436 | 0.558 |
| G | 0.603 | 0.610 | 0.441 | 0.627 |
| H | 0.606 | 0.591 | 0.465 | 0.630 |

Training loss falls from about 0.6 to about 0.4 while raw accuracy barely moves (0.56 to 0.59); for G at n=256, recall on the "false" class is only 0.15. A second version needs class-balanced adaptation data, a learning rate and number of steps chosen on a development set for each backbone, label-prior calibration before scoring, and confirmation that at least one backbone's accuracy rises monotonically with n before backbones are compared.

In all, the experiments comprise 215 training runs, about 20.8 single-GPU hours and about 1.0×10¹⁹ FLOPs of training compute.

### C. Glossary

| Term | Meaning |
|---|---|
| BabyLM | An open challenge to train language models within the amount of language a child is exposed to (10M or 100M words); the Strict-Small track allows 10M words |
| bpb (bits per byte) | Average number of bits needed per byte; lower means better language modelling, independent of the tokenizer |
| BLiMP | 67,000 English grammatical minimal pairs; a pair is correct if the model assigns the grammatical sentence a higher probability |
| Token and word | A token is a unit cut by the tokenizer; here one English word is about 1.57 tokens |
| Epoch | One full pass over the training set |
| Non-embedding parameters | Parameters excluding word embeddings and the output projection; a measure of the size of the model's body |
| Seed | The random number controlling initialization and data order; several seeds are run to estimate how much results vary |
| Paired difference | The difference between two models' results under the same random seed, which cancels part of the seed noise |
| Dropout | A regularization method that randomly zeroes part of the activations during training, to prevent overfitting |
| WSD learning-rate schedule | Warmup → Stable → Decay |
| Transformer, attention | A sequence model in which every position looks directly at all earlier positions; good at precise retrieval, with compute quadratic in length |
| LSTM | The classic recurrent neural network, whose state is a vector |
| Gated DeltaNet | A linear recurrent network whose state is a matrix (a fast key–value memory); its delta rule writes only the error, so it can overwrite old associations |
| Hybrid (H) | Mostly Gated DeltaNet layers, with one attention layer in every four |
| PPT (pre-pretraining) | Training for a while on synthetic data such as formal languages or logic before regular language pretraining |
| Dyck, shuffle-Dyck languages | Bracket-matching languages; in the shuffle version each bracket type is matched separately and different types may interleave |
| Inductive bias | The assumptions a learning algorithm brings beyond the data, such as the preferences built in by its architecture, objective or training order |
| Induction head, induction circuit | The attention structure in a Transformer that implements "last time A was followed by B, so on seeing A, predict B" |
| Horn rule | A logical rule of the form "if A and B, then C" |
| Local closed-world assumption | A declaration that all facts of a relation are listed, so anything not derivable is false |
| Open-world three-valued semantics | An underivable statement is "unknown" rather than "false"; it is "false" only if explicitly negated or if the relation is under the local closed-world assumption |
| Episode (rule induction) | A world plus a few labelled examples, with questions about new cases |
| Balanced accuracy | The mean of per-class recalls; always predicting one class scores only 1 / number of classes |
| Majority-class baseline | The raw accuracy obtained by always predicting the most common answer |
| Positive control | A model trained specifically on the synthetic data to confirm that the tasks are learnable, and hence that the measurement is valid |
| Effective data multiplier | How many times more data a Transformer needs to match a method's score at 10M words |
| Holm correction | A method that controls the probability of at least one false positive across several comparisons |
| MNTP | Masked next-token prediction: predict the next token while part of the input is masked; one of the objectives used by GPT-BERT |
| H200 | NVIDIA data-centre GPU with 143 GiB of memory |
