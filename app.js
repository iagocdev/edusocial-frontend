// app.js

// Espera o documento HTML carregar antes de executar o script
document.addEventListener("DOMContentLoaded", () => {

  // 1. Seleciona os elementos do HTML
  const loginForm = document.getElementById("login-form");
  const errorMessage = document.getElementById("error-message");

  // 2. Adiciona um "ouvinte" para o evento de "submit" do formulário
  loginForm.addEventListener("submit", async (event) => {
    // Impede que a página recarregue (comportamento padrão do form)
    event.preventDefault(); 

    // Esconde mensagens de erro antigas
    errorMessage.classList.add("hidden");

    // 3. Pega os valores dos campos
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    // 4. PREPARA OS DADOS PARA A API
    // Nosso backend (OAuth2PasswordRequestForm) espera dados de formulário, 
    // não JSON. Usamos URLSearchParams para formatar isso.
    const formData = new URLSearchParams();
    formData.append("username", email); // O backend espera 'username'
    formData.append("password", password);

    try {
      // 5. CHAMA A API! (Certifique-se que seu backend está rodando)
      const response = await fetch("http://127.0.0.1:8000/login/token", {
        method: "POST",
        body: formData,
        headers: {
          // O tipo de conteúdo que o OAuth2PasswordRequestForm espera
          "Content-Type": "application/x-www-form-urlencoded",
        },
      });

      // 6. Trata a resposta
      if (response.ok) {
        // SUCESSO!
        const data = await response.json();

        // 7. Salva o token no "cofre" do navegador (LocalStorage)
        localStorage.setItem("accessToken", data.access_token);

        // Avisa o usuário e o redireciona (futuramente)
      // SUCESSO! Redireciona para o feed
        window.location.href = "feed.html";

        // Próximo passo seria redirecionar para a página do feed:
        // window.location.href = "feed.html"; 

      } else {
        // FALHA! (Erro 401: E-mail ou senha errados)
        errorMessage.classList.remove("hidden");
      }
    } catch (error) {
      // FALHA! (Erro de rede, API desligada, etc.)
      console.error("Erro ao tentar fazer login:", error);
      errorMessage.innerText = "Erro de conexão. Tente novamente mais tarde.";
      errorMessage.classList.remove("hidden");
    }
  });
});