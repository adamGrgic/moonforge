// What each of the app's own lessons ever shipped with (src/earlier.ts), as its history has it. Written with the courses' own by
// `node scripts/courses.mjs earlier courses` (scripts/earlier.mjs), and not by hand. It is not made again as a lesson changes
// (docs/decisions/0040).

import type { Earlier } from '../earlier.ts';

export const OWN_EARLIER: Readonly<Record<string, Earlier>> = {
  "dots": {"titles":["A picture from a few lines"],"files":["dots.glsl"],"words":["5ddbb51efe1b0851","c6ce5977f09dbbc8","b290cec33d98cc82"],"code":["4ecff0a4b450405a","4f5fa13f779337eb"],"steps":{"2":["13429d86f10bb795","868c2853a2da5316"]},"names":["two.glsl"]},
  "gpu-chance": {"titles":["Chance without a memory"],"files":["chance.glsl"],"words":["85bf8b4afc3fa182","9ec6bd3604098cff","d0687ed3542b8726"],"code":["3527d1294f5ab927"],"steps":{"2":["8016c550553e311d"]},"names":["cells.glsl"]},
  "gpu-circle": {"titles":["A circle that nobody draws"],"files":["circle.glsl"],"words":["41dc7965a4831b8f","bf5b89cd15282205","281e84e094fd3b3b"],"code":["5855a20401031c04"],"steps":{"2":["57c9c57fde3def6f"],"3":["1061a781fcf2debc"]},"names":["oval.glsl","rings.glsl"]},
  "gpu-distance": {"titles":["Shapes are distances"],"files":["distance.glsl"],"words":["ed8cc308f8509dff","2e792e0382c8e867","d3d00ab8d54aefbe"],"code":["70566e7d32203a46"],"steps":{"2":["70566e7d32203a46"],"3":["70566e7d32203a46"]},"names":["grown.glsl","outline.glsl"]},
  "gpu-edge": {"titles":["Soft edges"],"files":["edge.glsl"],"words":["50bff6117c9a8b56","d46445de40d68ca7","d51d61a7c2fce7d4"],"code":["89444b18fe542bf5"],"steps":{"2":["84c0c19f930fa7d6"]},"names":["softring.glsl"]},
  "gpu-if": {"titles":["One question, two answers"],"files":["if.glsl"],"words":["24664f018bb2fb40","29b20dd60399f7d2","302057d61a6d96ae"],"code":["59549c7eb81d7684"],"steps":{"2":["5bd3c41369b4c1e1"],"3":["85a1ff1387016073"]},"names":["band.glsl","diagonal.glsl"]},
  "gpu-loop": {"titles":["A loop in every dot"],"files":["loop.glsl"],"words":["4819382e8a8b2b13","0bbd150a61b5301d","141cd875003592c8"],"code":["56d3edadd694d2d0"],"steps":{"2":["7b2264fe45507441"]},"names":["trace.glsl"]},
  "gpu-neighbour": {"titles":["No dot can see another"],"files":["neighbour.glsl"],"words":["dd13a97100c9058d","b2a970b6b9b9256c","7703cdcb5d541aed"],"code":["bb3137549cbd3a7d"],"steps":{"2":["f5360750adef7f4c"]},"names":["near.glsl"]},
  "gpu-noise": {"titles":["Clouds"],"files":["noise.glsl"],"words":["1f84804568c27737","facee064dd4a42a2","4fd1af7d4edc2365"],"code":["daba5078fa1214c3"],"steps":{"2":["8c7034369c53899e"]},"names":["layers.glsl"]},
  "gpu-one": {"titles":["One small program, a million dots"],"files":["one.glsl"],"words":["4a28d0570b8dbb8c","44f47e0a5742c6f0","82a93eeb5901b194","5237e982188c5e25"],"code":["15b775a9a164457c"],"steps":{"2":["e62502bfba450f98"]},"names":["mixed.glsl"]},
  "gpu-place": {"titles":["Each one knows its place"],"files":["place.glsl"],"words":["cc6d3b85a64ef3ea","00798e94a225d3fb","7b6a97ca1953d9f9"],"code":["bec06b632622c556"],"steps":{"2":["43d19f6e5d7c31e5"]},"names":["corners.glsl"]},
  "gpu-ray": {"titles":["Into the picture"],"files":["ray.glsl"],"words":["6ecf0da989475bb5","b1c9d4d7dcedf677","903f40b46ace3f82"],"code":["01a077b3eaa751d3"],"steps":{"2":["e8ea95c25b1cf8cd"],"3":["8e4fd11567488be2"]},"names":["depth.glsl","steps.glsl"]},
  "gpu-repeat": {"titles":["Many, for the price of one"],"files":["repeat.glsl"],"words":["5b5c3dbf90b95135","cd39fcb33cb9a49a","e9e6ae8d6d974a59"],"code":["2ed3112b600b7bac"],"steps":{"2":["c8c0ab3ba458d855"]},"names":["row.glsl"]},
  "gpu-time": {"titles":["Sixty pictures a second"],"files":["time.glsl"],"words":["6602cbd4d58b9cd4","f77e2135578fa464","d873bc7ab4527889"],"code":["a603104c4bd8a955"],"steps":{"2":["30471e46a06172c4"]},"names":["later.glsl"]},
  "list": {"titles":["A list in memory"],"files":["list.s"],"words":["cc456ac832ebd471","d46f1921c8fa6f42","fb0b61405670d3d7","d6a54c1d2e8dd8c9"],"code":["abf16517d9d29e3f"],"steps":{"2":["5614de054f3ca347"],"3":["b502b4bbc33021a5"]},"names":["mend.s","largest.s"]},
  "loop": {"titles":["Add up with a loop"],"files":["loop.s"],"words":["67e8b8b3c8dc0c77","bf69db6a6063ae86","1a74f1f4f08fa916","f513181147f3edc4"],"code":["f6d823f548be63e6"],"steps":{"2":["ca7ca1279209b98e"]},"names":["countdown.s"]},
  "moon": {"titles":["The moon on the water"],"files":["moon.glsl"],"words":["30416d8941d120b4","33215204f7fbe104","4852ffc1ce2bfc40"],"code":["6e9efb5341972337","3c70fc101ae278f9"],"steps":{"2":["8a6de4eda5f51b82","36ba198a2e34adc5"]},"names":["mirror.glsl"]},
};
