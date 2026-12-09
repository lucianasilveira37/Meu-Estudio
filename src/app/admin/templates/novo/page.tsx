
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import {
  ArrowLeft,
  Save,
  FileText,
  Palette,
  Library,
  Image,
} from "lucide-react";

type Tab = "dados" | "aparencia" | "modelos";

export default function NovoTemplatePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>("dados");
  const [templateName, setTemplateName] = useState("");
const [templateCategory, setTemplateCategory] = useState("Casamento");
const [templateDescription, setTemplateDescription] = useState("");
const supabase = createClient();
const [saving, setSaving] = useState(false);
const [saveMessage, setSaveMessage] = useState("");

async function handleSaveTemplate() {
  if (!templateName.trim()) {
    setSaveMessage("Informe o nome do template.");
    setActiveTab("dados");
    return;
  }

  setSaving(true);
  setSaveMessage("");

  const { error } = await supabase
    .from("invitation_templates")
    .insert({
      name: templateName.trim(),
      category: templateCategory,
      description: templateDescription.trim() || null,
      template_content: {},
      is_active: true,
    });

  setSaving(false);

  if (error) {
    setSaveMessage(`Erro ao salvar: ${error.message}`);
    return;
  }

  router.push("/admin");
}

  const tabs = [
    { id: "dados" as Tab, label: "Dados", icon: FileText },
    { id: "aparencia" as Tab, label: "Aparência", icon: Palette },
    { id: "modelos" as Tab, label: "Modelos", icon: Library },
  ];

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white px-6 py-5">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.push("/admin")}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div>
              <h1 className="text-xl font-bold text-gray-900">
                Criar template
              </h1>
              <p className="text-sm text-gray-500">
                Monte um novo modelo de convite
              </p>
            </div>
          </div>

         <button
  type="button"
  onClick={handleSaveTemplate}
  disabled={saving}
  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
>
  <Save className="h-4 w-4" />
  {saving ? "Salvando..." : "Salvar template"}
</button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {saveMessage && (
  <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
    {saveMessage}
  </div>
)}
        <nav className="mb-8 flex gap-3 border-b border-gray-200">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium ${
                  activeTab === tab.id
                    ? "border-violet-600 text-violet-700"
                    : "border-transparent text-gray-500 hover:text-gray-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {activeTab === "dados" && (
          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Dados do template
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Defina as informações básicas do modelo.
            </p>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Nome do template
                  
                </label>
                <input
  type="text"
  placeholder="Ex.: Casamento floral"
  value={templateName}
  onChange={(e) => setTemplateName(e.target.value)}
  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-500"
/>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Categoria
                </label>
                <select
  value={templateCategory}
  onChange={(e) => setTemplateCategory(e.target.value)}
  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-500"
>
                  <option>Casamento</option>
                  <option>Aniversário</option>
                  <option>Infantil</option>
                  <option>Chá de bebê</option>
                  <option>Formatura</option>
                  <option>Outros</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Descrição
                </label>
             <textarea
  rows={3}
  placeholder="Descreva o estilo deste template..."
  value={templateDescription}
  onChange={(e) => setTemplateDescription(e.target.value)}
  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-500"
/>
              </div>
            </div>
          </section>
        )}

        {activeTab === "aparencia" && (
          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <Palette className="mb-3 h-8 w-8 text-violet-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              Aparência do convite
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Aqui vamos configurar fundos, cores, fontes, molduras e decorações.
            </p>
          </section>
        )}

        {activeTab === "modelos" && (
          <section className="rounded-2xl border border-gray-200 bg-white p-6">
            <Library className="mb-3 h-8 w-8 text-violet-600" />
            <h2 className="text-lg font-semibold text-gray-900">
              Biblioteca de materiais
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Aqui vamos buscar fundos, molduras, elementos e ícones cadastrados na Biblioteca.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}
