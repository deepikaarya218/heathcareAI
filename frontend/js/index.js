
// LOGIN FORM

const loginForm = document.querySelector(".login-section form");

loginForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    const email = loginForm.querySelector('input[type="email"]').value.trim();

    const password = loginForm.querySelector('input[type="password"]').value;

    if (!email || !password) {
        alert("Please enter email and password.");
        return;
    }

    try {

        // Connect login API here

        const response = await fetch("http://localhost:5000/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "Invalid email or password.");
            return;
        }

        // Save authentication token
        if (data.token) {
            localStorage.setItem("token", data.token);
        }

        alert("Login successful!");

        window.location.href = "dashboard.html";

    } catch (error) {

        console.error("Login Error:", error);
        alert("Unable to connect to server. Please try again.");

    }

});


// FORGOT PASSWORD

const forgotPassword = document.querySelector(".remember a");

forgotPassword.addEventListener("click", function(e) {

    e.preventDefault();

    window.location.href = "forget.html";

});


// GOOGLE LOGIN

const googleButton = document.querySelector(".google-btn");

googleButton.addEventListener("click", function() {

    // Connect Google OAuth authentication here

    alert("Google Login integration is pending.");

});
