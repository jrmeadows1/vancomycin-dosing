# Vancomycin Dosing

A phone calculator for pharmacists doing vancomycin consults. Enter the patient or the levels, and it shows the dose with its predicted AUC, peak and trough.

**Open or install it:** https://jrmeadows1.github.io/vancomycin-dosing/?install

Once installed, it works with no signal.

## What each tab does

- **Start:** loading dose, and a starting regimen from CrCl. Also covers AKI, hemodialysis and CRRT.
- **First dose:** a regimen from two levels after the first dose, or after a later dose if you add the level before it.
- **Steady state:** AUC on the current dose, and a new dose if it needs one. Takes two levels, or a trough alone as an estimate. It asks for the dose number, and when levels are early, the load and how long until the next dose. It then adds up the doses given instead of assuming steady state.
- **Peds:** starting doses for neonates and children.

**The math** on each tab shows every equation with the patient's numbers filled in.

## How it picks a dose

1. AUC of 400 to 600
2. Trough of 10 to 20 mcg/mL, or 15 to 20 when you choose meningitis
3. A dose worth ordering, 7.5 to 30 mg/kg
4. q8h, q12h or q24h before q6h, q18h or q36h
5. Trough closest to 10 to 15 mcg/mL
6. 10 to 20 mg/kg actual weight

On First dose and Steady state, children follow the UK HealthCare method instead: the daily dose for an AUC of 500, at the current or calculated interval, with a trough goal set by the infection.

The dose list ranks every dose with an AUC of 400 to 600 and a trough of 10 to 20 this way, across all intervals, and shows the best 5 in order. Up to 3 doses with a trough just under the goal (9.0 to 9.9, or 14.0 to 14.9 for meningitis) are listed below them. If no dose meets both goals, the best of those is suggested, and if there are none, the closest dose.

No single dose is over 2,500 mg. With a BMI of 30 or more, starting doses stay at or under 4,500 mg a day. Elsewhere the daily dose is not limited, but it warns above 4,500 mg.

## Good to know

- It is for pharmacists and does only the math. It doesn't replace your hospital's protocol or your judgment. Check every dose before using it.
- The equations and dose tables come from the UK HealthCare Clinical Pharmacokinetics Service and Anticoagulation Guidelines, September 2020. This is not a UK HealthCare product. Differences from that guideline, and the limits of the math, are listed in the app under **About**.
- With a BMI of 30 or more, starting doses are hard to predict and are held to 4,500 mg a day. Two levels after the first dose are worth getting.
- Don't enter patient names or record numbers. Nothing you type leaves the phone.
- It hasn't been tested on a real iPhone or Android phone yet. Try the sample patients before you rely on it.

## Updates and problems

The version number is at the bottom of **About**. When there is a newer version, the app loads it by itself, or shows "A new version is ready" if you are in the middle of a patient.

To report a problem, tell the person who shared the app with you and include the version number. If you have a GitHub account, you can also open an issue at https://github.com/jrmeadows1/vancomycin-dosing/issues. Leave out anything that could identify a patient.

The source files, tests and steps for making changes are in the [source](source) folder.

The Inter font inside the app is used under the SIL Open Font License (see OFL.txt).
