# Lab 8 Reflection

### 1. What was your baseline score, and what was it after your prompt change? Would you have known whether the change helped without the evaluation?

My baseline score was 12 out of 13, and after changing the prompt, my score improved to 13 out of 13. The original prompt had difficulty understanding bodyweight exercises without a specified weight. I updated the prompt so that exercises without added weight would use 0 lbs. Without the evaluation, I probably would not have noticed this issue because most of the other inputs worked correctly. The evaluation helped me identify a specific problem and measure whether my changes actually improved the AI feature.

### 2. What did the prompt injection do? What protects your system: the prompt or the code around it?

One of the prompt injections successfully tricked the AI into returning an exercise named "hacked" with 1,000 reps. After updating the prompt to ignore instructions within workout descriptions, the final evaluation passed all 16 test cases. Both the prompt and the surrounding code help protect the system. However, the code provides additional protection by validating the AI's output and requiring the user to review the information before saving it. This is important because the AI can still make mistakes.

### 3. When the model is wrong, what does the user see, and how do they recover?

When the AI receives incomplete information, it asks the user for clarification instead of guessing. For example, entering "bicep curls 25 lbs" causes it to ask how many reps were performed. If the AI returns incorrect information, the user can manually edit the exercise, weight, or reps before saving. If the AI service fails, users can still enter their workouts manually. I designed the feature this way so that users remain in control of their workout data.
