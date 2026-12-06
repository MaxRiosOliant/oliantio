/** First word is the given name. Everything after it is the family name. */
export function splitPersonName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  return {
    firstname: parts[0] ?? "",
    lastname: parts.slice(1).join(" "),
  }
}

export function personNameFields(fullName: string) {
  const { firstname, lastname } = splitPersonName(fullName)
  const fields = [{ name: "firstname", value: firstname }]
  if (lastname) fields.push({ name: "lastname", value: lastname })
  return fields
}
