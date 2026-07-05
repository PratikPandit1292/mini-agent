import os
import json
from dotenv import load_dotenv
from groq import Groq
from tools import calculator, get_weather
from tools import get_current_time, wikipedia_search, convert_currency

load_dotenv()
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# Step 1: Describe your tools (OpenAI-style function schema)
tools = [
    {
        "type": "function",
        "function": {
            "name": "calculator",
            "description": "Evaluates a basic math expression and returns the result",
            "parameters": {
                "type": "object",
                "properties": {
                    "expression": {
                        "type": "string",
                        "description": "A math expression, e.g. '47 * 89'"
                    }
                },
                "required": ["expression"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_weather",
            "description": "Gets current weather for a given city",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {
                        "type": "string",
                        "description": "City name, e.g. 'Mumbai'"
                    }
                },
                "required": ["city"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_current_time",
            "description": "Gets the current time in a given city",
            "parameters": {
                "type": "object",
                "properties": {
                    "city": {"type": "string", "description": "City name, e.g. 'Tokyo'"}
                },
                "required": ["city"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "wikipedia_search",
            "description": "Searches Wikipedia and returns a short summary about a topic",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Topic to search, e.g. 'Albert Einstein'"}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "convert_currency",
            "description": "Converts an amount from one currency to another using live exchange rates",
            "parameters": {
                "type": "object",
                "properties": {
                    "amount": {"type": "number", "description": "Amount to convert"},
                    "from_currency": {"type": "string", "description": "3-letter currency code, e.g. 'USD'"},
                    "to_currency": {"type": "string", "description": "3-letter currency code, e.g. 'INR'"}
                },
                "required": ["amount", "from_currency", "to_currency"]
            }
        }
    }
]


def run_tool(name, tool_input):
    if name == "calculator":
        return calculator(tool_input["expression"])
    elif name == "get_weather":
        return get_weather(tool_input["city"])
    elif name == "get_current_time":
        return get_current_time(tool_input["city"])
    elif name == "wikipedia_search":
        return wikipedia_search(tool_input["query"])
    elif name == "convert_currency":
        return convert_currency(
            tool_input["amount"], tool_input["from_currency"], tool_input["to_currency"]
        )
    return "Unknown tool"


def run_agent(user_message: str):
    logs = []
    messages = [{
            "role": "system",
            "content": "You are a helpful assistant. After using tools, give a natural, conversational final answer using the results. Never describe the JSON structure, field names, or data format of tool outputs — just state the actual information naturally."
        },
        {"role": "user", "content": user_message}]

    while True:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=messages,
            tools=tools
        )

        msg = response.choices[0].message

        if not msg.tool_calls:
            return {"final_answer": msg.content, "tool_logs": logs}

        # Add assistant's tool call request to conversation history
        messages.append(msg)

        for tool_call in msg.tool_calls:
            tool_name = tool_call.function.name
            tool_input = json.loads(tool_call.function.arguments)

            print(f"🔧 Groq is calling: {tool_name}({tool_input})")
            result = run_tool(tool_name, tool_input)
            print(f"✅ Result: {result}")

            logs.append({"tool": tool_name, "input": tool_input, "result": result})

            # Send tool result back
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(result)
            })


if __name__ == "__main__":
    result = run_agent("What time is it in Tokyo, who was Alan Turing, and convert 500 USD to INR?")
    print("\nFinal answer:", result["final_answer"])