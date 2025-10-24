// feed.js

document.addEventListener("DOMContentLoaded", () => {
  // 1. Seleciona os elementos da página
  const welcomeMessage = document.getElementById("welcome-message");
  const logoutButton = document.getElementById("logout-button");
  const videoFeedContainer = document.getElementById("video-feed-container");
  
  // 2. Pega o token do "cofre" (localStorage)
  const token = localStorage.getItem("accessToken");

  // 3. O "Segurança" da página
  if (!token) {
    window.location.href = "index.html"; 
    return;
  }

  // 4. Busca os dados do usuário
  fetchUserData(token);
  
  // 5. Busca os vídeos para o feed
  fetchVideos(token);

  // 6. Configura o botão de Sair
  logoutButton.addEventListener("click", () => {
    localStorage.removeItem("accessToken"); CVs
    window.location.href = "index.html"; 
  });
  
  // --- NOVO: Event Listener para os Likes (Event Delegation) ---
  // Adicionamos um único "ouvinte" ao container pai
  videoFeedContainer.addEventListener("click", async (event) => {
    // 1. Verificamos se o que foi clicado é um botão de like
    // Usamos .closest() para pegar o botão mesmo se o usuário clicar no ícone ❤️
    const likeButton = event.target.closest(".like-button");
    
    if (likeButton) {
      // 2. Se for, pegamos o ID do vídeo que guardamos no data attribute
      const videoId = likeButton.dataset.videoId;
      
      // 3. Chamamos nossa nova função para lidar com o like
      await handleLikeClick(videoId, token, likeButton);
    }
  });

  
  // --- NOSSAS FUNÇÕES ---

  // (fetchUserData não muda em nada)
  async function fetchUserData(token) {
    try {
      const response = await fetch("http://127.0.0.1:8000/users/me", {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const user = await response.json();
        welcomeMessage.textContent = `Olá, ${user.full_name}!`; 
      } else if (response.status === 401) {
        localStorage.removeItem("accessToken");
        window.location.href = "index.html";
      }
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
    }
  }

  // (fetchVideos não muda em nada)
  async function fetchVideos(token) {
    try {
      const response = await fetch("http://127.0.0.1:8000/videos/", {
        method: "GET",
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const videos = await response.json();
        videoFeedContainer.innerHTML = ""; 
        videos.forEach(video => {
          const videoElement = createVideoPost(video);
          videoFeedContainer.appendChild(videoElement);
        });
      }
    } catch (error) {
      console.error("Erro ao buscar vídeos:", error);
      videoFeedContainer.innerHTML = "<p class='text-red-500'>Falha ao carregar o feed.</p>";
    }
  }

  // --- ATUALIZADO: Função para criar o post de vídeo ---
  function createVideoPost(video) {
    // Pega a URL do nosso banco
    const videoUrl = video.url;
    
    // Tenta extrair o ID do YouTube de uma URL padrão
    let embedUrl = "https://www.youtube.com/embed/5m4J-1-L-sA"; // URL Padrão
    try {
      const urlObj = new URL(videoUrl);
      if (urlObj.hostname.includes("youtube.com")) {
        const videoId = urlObj.searchParams.get("v");
        if (videoId) {
          embedUrl = `https://www.youtube.com/embed/${videoId}`;
        }
      }
    } catch (e) {
      console.warn("URL do vídeo não é um link do YouTube válido:", videoUrl);
    }

    const article = document.createElement("article");
    article.className = "rounded-lg bg-white p-6 shadow-md";
    
    article.innerHTML = `
      <h2 class="mb-2 text-xl font-semibold text-gray-900">
        ${video.title}
      </h2>
      <p class="mb-4 text-gray-600">
        ${video.description}
      </p>
      <div class="aspect-video">
        <iframe 
          class="h-full w-full rounded-lg" 
          src="${embedUrl}" 
          title="YouTube video player" 
          frameborder="0" 
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
          allowfullscreen>
        </iframe>
      </div>
      
      <div class="mt-4 flex items-center space-x-4">
        <<button 
        class="like-button flex items-center space-x-1 text-gray-500 hover:text-red-500" 
        data-video-id="${video.id}">

        <span class="text-xl"> ❤️ </span> 
        <span>Gostei</span>
        </button>
        <button class="flex items-center space-x-1 text-gray-500 hover:text-indigo-500">
          <span>💬</span>
          <span>Comentar</span>
        </button>
      </div>
    `;
    return article;
  }

  // --- NOVO: Função para lidar com o clique no Like ---
  async function handleLikeClick(videoId, token, buttonElement) {
    try {
      // 1. Chama nossa API de "toggle"
      const response = await fetch(`http://127.0.0.1:8000/videos/${videoId}/like`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const result = await response.json();
        
        // 2. Atualiza a cor do botão com base na resposta da API
        if (result.liked === true) {
          // Usuário curtiu: Adiciona a classe de cor vermelha
          buttonElement.classList.add("text-red-500");
          buttonElement.classList.remove("text-gray-500");
        } else {
          // Usuário descurtiu: Remove a classe vermelha
          buttonElement.classList.remove("text-red-500");
          buttonElement.classList.add("text-gray-500");
        }
      } else {
        alert("Falha ao curtir o vídeo. Tente novamente.");
      }
    } catch (error) {
      console.error("Erro ao processar o like:", error);
      alert("Erro de conexão ao curtir.");
    }
  }

});