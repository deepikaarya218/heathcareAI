// LOGIN FORM

const loginForm = document.querySelector(".login-section form");

if (loginForm) {
    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const email = loginForm.querySelector('input[type="email"]').value.trim();
        const password = loginForm.querySelector('input[type="password"]').value;

        if (!email || !password) {
            alert("Please enter email and password.");
            return;
        }

        try {
            const response = await fetch(
                "http://localhost:5000/api/auth/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    credentials: "include",
                    body: JSON.stringify({ email, password })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || "Invalid email or password.");
                return;
            }

            localStorage.setItem("token", data.token);

            alert("Login successful!");
            window.location.href = "dashboard.html";

        } catch (error) {
            console.error("Login Error:", error);
            alert("Unable to connect to server.");
        }
    });
}


// FORGOT PASSWORD

const forgotPassword = document.querySelector(".remember a");

if (forgotPassword) {
    forgotPassword.addEventListener("click", function (e) {
        e.preventDefault();
        window.location.href = "forget.html";
    });
}


// GOOGLE LOGIN CALLBACK

async function handleGoogleCredentialResponse(response) {

    console.log("Google callback executed!");
    console.log("Google credential received:", !!response?.credential);

    if (!response || !response.credential) {
        alert("Google authentication failed.");
        return;
    }

    try {
        const result = await fetch(
            "http://localhost:5000/api/auth/google",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    credential: response.credential
                })
            }
        );

        const data = await result.json();

        if (!result.ok) {
            alert(data.message || "Google login failed.");
            return;
        }

        localStorage.setItem("token", data.token);

        alert("Google login successful!");

        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Google Login Error:", error);
        alert("Unable to connect to server.");
    }
}


// Make callback globally accessible to Google

window.handleGoogleCredentialResponse =
    handleGoogleCredentialResponse;