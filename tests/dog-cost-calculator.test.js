import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { calculateDogCosts, ovmaCanineCostSource } from "../src/utils/dog-cost-calculator.js";

const puppy = { lifeStage: "puppy", grooming: "low" };

test("puppy food tier and size change the first-year food and total", () => {
  const standard = calculateDogCosts(puppy);
  const fresh = calculateDogCosts({ ...puppy, foodTier: "fresh" });
  const small = calculateDogCosts({ ...puppy, size: "small" });
  assert.equal(standard.firstYear, 4250);
  assert.equal(standard.firstYearCosts.Food, 866);
  assert.equal(Math.round(fresh.firstYear), 4986);
  assert.equal(Math.round(fresh.firstYearCosts.Food), 1602);
  assert.ok(small.firstYearCosts.Food < standard.firstYearCosts.Food);
});

test("puppy training uses the selected tier without stacking the benchmark class", () => {
  const none = calculateDogCosts(puppy);
  const group = calculateDogCosts({ ...puppy, training: "occasional" });
  const privateTraining = calculateDogCosts({ ...puppy, training: "regular" });
  assert.equal(none.firstYearCosts.Training, 0);
  assert.equal(group.firstYear - none.firstYear, 565);
  assert.equal(privateTraining.firstYear - none.firstYear, 900);
  assert.equal(privateTraining.firstYear, 5150);
});

test("starter supplies add exactly once at every horizon", () => {
  for (const lifeStage of ["adult", "senior", "puppy"]) {
    const options = { lifeStage, grooming: "low" };
    const noSetup = calculateDogCosts(options);
    const setup = calculateDogCosts({ ...options, startup: "basic" });
    assert.equal(setup.recurringAnnual, noSetup.recurringAnnual);
    for (const key of ["firstYear", "tenYear", "fifteenYear"]) {
      assert.equal(setup[key] - noSetup[key], 350, `${lifeStage} ${key}`);
    }
    if (lifeStage === "puppy") {
      assert.equal(setup.firstYearCosts["Essentials and toys"], 0);
      assert.equal(setup.firstYearCosts["One-time starter supplies"], 350);
    }
  }
});

test("a puppy transitions to adult ongoing costs with the chosen options", () => {
  const opts = { foodTier: "premium", insurance: "none", careServices: "occasional", emergencyFund: 600 };
  const first = calculateDogCosts({ ...opts, lifeStage: "puppy" });
  const adult = calculateDogCosts({ ...opts, lifeStage: "adult" });
  assert.deepEqual(first.costs, adult.costs);
  assert.equal(first.firstYearCosts["Pet insurance"], 0);
  assert.equal(first.firstYearCosts["Emergency fund reserve"], 600);
  assert.equal(first.tenYear, first.firstYear + adult.recurringAnnual * 9);
  assert.equal(first.fifteenYear, first.firstYear + adult.recurringAnnual * 14);
});

test("both existing guides point to the updated Ontario benchmark", () => {
  const updates = JSON.parse(readFileSync(new URL("../src/data/dog-cost-guide-updates.json", import.meta.url)));
  assert.deepEqual(Object.keys(updates).sort(), ["puppy-first-year-cost-canada", "real-cost-of-owning-a-dog-canada"]);
  for (const post of Object.values(updates)) {
    assert.ok(post.body.includes(ovmaCanineCostSource));
    assert.match(post.body, /\$5,142 to \$5,245/);
    assert.doesNotMatch(post.body, /\$5,118|\$5,493|\$5,595/);
  }
  assert.match(updates["real-cost-of-owning-a-dog-canada"].body, /\$4,993/);
});
