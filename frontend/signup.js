
const step1 = document.getElementById("step1");
const step2 = document.getElementById("step2");
const progressBar = document.getElementById("progressBar");
const form = document.getElementById("signupForm");

let selectedAccount = "patient";

// ==================================
// ACCOUNT TYPE SELECTION
// ==================================

const accountOptions = document.querySelectorAll(".account-option");

accountOptions.forEach(option => {
    option.addEventListener("click", () => {
        selectedAccount = option.dataset.account;

        accountOptions.forEach(item => {
            const selected = item === option;

            item.classList.toggle("selected", selected);
            item.setAttribute("aria-pressed", String(selected));

            item.querySelector(".radio-check").textContent =
                selected ? "✓" : "";
        });
    });
});

// ==================================
// CONTINUE TO REGISTRATION
// ==================================

document.getElementById("continueBtn").addEventListener("click", () => {
    step1.classList.remove("active");
    step2.classList.add("active");

    document.getElementById("step2Label").textContent =
        `STEP 02 OF 02 · ${selectedAccount.toUpperCase()} ACCOUNT`;

    progressBar.style.width = "100%";
    progressBar.style.marginLeft = "0";

    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ==================================
// BACK TO ACCOUNT SELECTION
// ==================================

document.getElementById("backBtn").addEventListener("click", () => {
    step2.classList.remove("active");
    step1.classList.add("active");

    progressBar.style.width = "46%";
    progressBar.style.marginLeft = "44.5%";

    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ==================================
// SHOW / HIDE PASSWORD
// ==================================

document.querySelectorAll(".toggle-password").forEach(button => {
    button.addEventListener("click", () => {
        const input = button.parentElement.querySelector("input");
        const isPassword = input.type === "password";

        input.type = isPassword ? "text" : "password";
        button.textContent = isPassword ? "◉" : "◎";

        button.setAttribute(
            "aria-label",
            isPassword ? "Hide password" : "Show password"
        );
    });
});

// ==================================
// ERROR HANDLING
// ==================================

function showError(input, message) {
    input.classList.toggle("invalid", Boolean(message));

    const errorElement = input.closest(".field")?.querySelector(".error");

    if (errorElement) {
        errorElement.textContent = message || "";
    }
}

// ==================================
// FORM VALIDATION
// ==================================

function validateForm() {
    let valid = true;

    const name = form.elements.name;
    const email = form.elements.email;
    const phone = form.elements.phone;
    const dob = form.elements.dob;
    const password = form.elements.password;
    const confirmPassword = form.elements.confirmPassword;
    const terms = form.elements.terms;

    // NAME
    const nameError =
        name.value.trim().length >= 2
        ? ""
        : "Please enter your full name.";

    showError(name, nameError);

    // EMAIL
    const emailError =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())
        ? ""
        : "Enter a valid email address.";

    showError(email, emailError);

    // PHONE
    const phoneError =
        /^[6-9]\d{9}$/.test(phone.value.trim())
        ? ""
        : "Enter a valid 10-digit mobile number.";

    showError(phone, phoneError);

    // DATE OF BIRTH
    const dobDate = dob.value ? new Date(`${dob.value}T00:00:00`) : null;

    const dobError =
        dobDate && !Number.isNaN(dobDate.getTime()) &&
        dobDate <= new Date()
        ? ""
        : "Please select a valid date of birth.";

    showError(dob, dobError);

    // PASSWORD
    const passwordStrong =
        password.value.length >= 8 &&
        /[A-Za-z]/.test(password.value) &&
        /[0-9]/.test(password.value) &&
        /[^A-Za-z0-9]/.test(password.value);

    const passwordError =
        passwordStrong
        ? ""
        : "Use 8+ characters with letters, numbers and symbols.";

    showError(password, passwordError);

    // CONFIRM PASSWORD
    const confirmError =
        confirmPassword.value &&
        confirmPassword.value === password.value
        ? ""
        : "Passwords do not match.";

    showError(confirmPassword, confirmError);

    // TERMS
    const termsError = document.getElementById("termsError");

    termsError.textContent = terms.checked
        ? ""
        : "Please accept the Terms and Privacy Policy.";

    if (
        nameError ||
        emailError ||
        phoneError ||
        dobError ||
        passwordError ||
        confirmError ||
        !terms.checked
    ) {
        valid = false;
    }

    return valid;
}

// ==================================
// SIGNUP API INTEGRATION
// ==================================

form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!validateForm()) return;

    const submitButton = form.querySelector(".create-btn");
    const originalText = submitButton.innerHTML;

    const payload = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        phone: form.elements.phone.value.trim(),
        dob: form.elements.dob.value,
        password: form.elements.password.value,
        confirmPassword: form.elements.confirmPassword.value,
        role: selectedAccount,
        terms: form.elements.terms.checked
    };

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
        const response = await fetch("http://localhost:5000/api/auth/signup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Registration failed.");
        }

        form.reset();

        alert(result.message || "Account created successfully!");

        if (result.user.role === "patient") {
            window.location.href = "/patient-dashboard.html";
        } else {
            window.location.href = "/doctor-dashboard.html";
        }

    } catch (error) {
        alert(error.message || "Something went wrong. Please try again.");
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = originalText;
    }
});

// ==================================
// CLEAR ERRORS WHILE TYPING
// ==================================

form.querySelectorAll("input").forEach(input => {
    input.addEventListener("input", () => {

        if (input.type !== "checkbox") {
            showError(input, "");
        }

        const password = form.elements.password;
        const confirmPassword = form.elements.confirmPassword;

        if (
            input === password ||
            input === confirmPassword
        ) {
            if (confirmPassword.value) {
                showError(
                    confirmPassword,
                    confirmPassword.value === password.value
                    ? ""
                    : "Passwords do not match."
                );
            }
        }
    });
});

// ==================================
// PHONE INPUT RESTRICTION
// ==================================

form.elements.phone.addEventListener("input", event => {
    event.target.value = event.target.value
        .replace(/\D/g, "")
        .slice(0, 10);
});
