function createSalt() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: new TextEncoder().encode(salt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    key,
    256
  )
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function get(apiBaseUrl, endpoint) {
  const response = await fetch(`${apiBaseUrl}/${endpoint}`)

  if (!response.ok) {
    throw new Error('Erro ao obter os dados')
  }

  return await response.json()
}

export async function createUser(apiBaseUrl, { name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const existingResponse = await fetch(
    `${apiBaseUrl}/users?email=${encodeURIComponent(normalizedEmail)}`
  )

  if (!existingResponse.ok) {
    throw new Error('Não foi possível verificar se o email já está registado.')
  }

  const existingUsers = await existingResponse.json()
  if (existingUsers.length > 0) {
    throw new Error('Já existe uma conta com este email.')
  }

  const passwordSalt = createSalt()
  const passwordHash = await hashPassword(password, passwordSalt)
  const user = {
    name: name.trim(),
    email: normalizedEmail,
    passwordSalt,
    passwordHash,
    badges: [],
    createdAt: new Date().toISOString()
  }

  const response = await fetch(`${apiBaseUrl}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(user)
  })

  if (!response.ok) {
    throw new Error('Não foi possível guardar a conta.')
  }

  const savedUser = await response.json()
  if (typeof savedUser.id !== 'string') {
    throw new Error('A API não devolveu um ID de utilizador válido.')
  }

  return {
    id: savedUser.id,
    name: savedUser.name,
    email: savedUser.email,
    badges: savedUser.badges
  }
}

export async function loginUser(apiBaseUrl, { email, password }) {
  const normalizedEmail = email.trim().toLowerCase()
  const response = await fetch(
    `${apiBaseUrl}/users?email=${encodeURIComponent(normalizedEmail)}`
  )

  if (!response.ok) {
    throw new Error('Não foi possível verificar o email.')
  }

  const users = await response.json()
  if (users.length === 0) {
    throw new Error('Email ou palavra-passe inválidos.')
  }

  const user = users[0]
  const passwordHash = await hashPassword(password, user.passwordSalt)

  if (passwordHash !== user.passwordHash) {
    throw new Error('Email ou palavra-passe inválidos.')
  }

  return user
}

export async function updateUserBadges(apiBaseUrl, userId, badges) {
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new Error('É necessário um utilizador para guardar as insígnias.')
  }

  const response = await fetch(`${apiBaseUrl}/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ badges })
  })

  if (!response.ok) {
    throw new Error('Não foi possível guardar as insígnias.')
  }

  return await response.json()
}

export async function getUserGameHistory(apiBaseUrl, userId) {
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new Error('É necessário um utilizador para carregar o histórico.')
  }

  const response = await fetch(
    `${apiBaseUrl}/gameHistory?userId=${encodeURIComponent(userId)}`
  )

  if (!response.ok) {
    throw new Error('Não foi possível carregar o histórico de partidas.')
  }

  const history = await response.json()
  return history.sort((left, right) => left.createdAt.localeCompare(right.createdAt))
}

export async function postGameDecision(apiBaseUrl, decision) {
  // Se a resposta ao POST se perder, a decisão pode já estar guardada.
  if (decision.eventId) {
    const response = await fetch(apiBaseUrl + '/gameHistory?eventId=' + encodeURIComponent(decision.eventId))
    if (!response.ok) throw new Error('Não foi possível verificar o histórico.')
    const existing = await response.json()
    if (existing.length > 0) return existing[0]
  }

  const response = await fetch(`${apiBaseUrl}/gameHistory`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(decision)
  })

  if (!response.ok) {
    throw new Error('Não foi possível guardar a decisão no histórico.')
  }

  return await response.json()
}
